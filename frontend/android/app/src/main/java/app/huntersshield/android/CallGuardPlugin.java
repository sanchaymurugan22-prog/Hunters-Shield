package app.huntersshield.android;

import android.Manifest;
import android.app.role.RoleManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioManager;
import android.os.Build;
import android.telecom.TelecomManager;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONException;

/**
 * CallGuard: what Android lets an ordinary app do about scam calls.
 * - isOnCall: asks once for the phone permission and says whether a phone call is going on
 * - callState: the same without ever asking, for checking every second while someone pays. It also sees
 *   WhatsApp and video calls (through the phone's sound mode), and tells a held call from an active one
 * - endCall: end the call when Hunter Guardian stops a scam (Android may refuse on newer versions;
 *   the app then asks the person to hang up)
 * - setBlockedNumbers + requestScreening: reject calls from numbers on the Shared Scam List before
 *   they ring, through Android's call screening role
 * Putting a call on hold is only possible for the phone's dialer app, so the app cuts the call instead.
 * WhatsApp and other internet calls can be seen but not cut by another app: the person hangs up.
 */
@CapacitorPlugin(
    name = "CallGuard",
    permissions = {
        @Permission(alias = "phone", strings = { Manifest.permission.READ_PHONE_STATE }),
        @Permission(alias = "endCall", strings = { Manifest.permission.ANSWER_PHONE_CALLS })
    }
)
public class CallGuardPlugin extends Plugin {

    static final String PREFS = "hunters_shield_callguard";
    static final String BLOCKED = "blocked_numbers";

    @PluginMethod
    public void isOnCall(PluginCall call) {
        if (getPermissionState("phone") != PermissionState.GRANTED) {
            requestPermissionForAlias("phone", call, "onPhonePermission");
            return;
        }
        resolveOnCall(call);
    }

    @PermissionCallback
    private void onPhonePermission(PluginCall call) {
        if (getPermissionState("phone") != PermissionState.GRANTED) {
            JSObject out = new JSObject();
            out.put("onCall", false);
            out.put("allowed", false);
            call.resolve(out);
            return;
        }
        resolveOnCall(call);
    }

    private void resolveOnCall(PluginCall call) {
        JSObject out = new JSObject();
        boolean onCall = false;
        try {
            TelecomManager telecom = (TelecomManager) getContext().getSystemService(Context.TELECOM_SERVICE);
            onCall = telecom != null && telecom.isInCall();
        } catch (SecurityException ignored) {
            // permission was withdrawn: report "not known" as not on a call
        }
        out.put("onCall", onCall);
        out.put("allowed", true);
        call.resolve(out);
    }

    /** What is going on right now: kind = none, phone or internet (WhatsApp, video call); held = on hold. Never asks anything. */
    @PluginMethod
    public void callState(PluginCall call) {
        AudioManager audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        int mode = audio == null ? AudioManager.MODE_NORMAL : audio.getMode();
        String kind = "none";
        boolean held = false;
        if (mode == AudioManager.MODE_IN_CALL) {
            kind = "phone";
        } else if (mode == AudioManager.MODE_IN_COMMUNICATION) {
            // Calls over Wi-Fi made by the phone app can use this mode too: those the phone can cut.
            kind = inManagedCall() ? "phone" : "internet";
        } else if (mode == AudioManager.MODE_NORMAL && inManagedCall()) {
            // A call exists but the phone's sound is not in call mode: it is on hold.
            kind = "phone";
            held = true;
        }
        JSObject out = new JSObject();
        out.put("kind", kind);
        out.put("held", held);
        call.resolve(out);
    }

    private boolean inManagedCall() {
        if (getPermissionState("phone") != PermissionState.GRANTED) return false;
        try {
            TelecomManager telecom = (TelecomManager) getContext().getSystemService(Context.TELECOM_SERVICE);
            return telecom != null && telecom.isInManagedCall();
        } catch (SecurityException ignored) {
            return false;
        }
    }

    @PluginMethod
    public void endCall(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) {
            JSObject out = new JSObject();
            out.put("ended", false);
            call.resolve(out);
            return;
        }
        if (getPermissionState("endCall") != PermissionState.GRANTED) {
            requestPermissionForAlias("endCall", call, "onEndCallPermission");
            return;
        }
        doEndCall(call);
    }

    @PermissionCallback
    private void onEndCallPermission(PluginCall call) {
        doEndCall(call);
    }

    @SuppressWarnings("deprecation")
    private void doEndCall(PluginCall call) {
        boolean ended = false;
        try {
            TelecomManager telecom = (TelecomManager) getContext().getSystemService(Context.TELECOM_SERVICE);
            if (telecom != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) ended = telecom.endCall();
        } catch (SecurityException ignored) {
            ended = false;
        }
        JSObject out = new JSObject();
        out.put("ended", ended);
        call.resolve(out);
    }

    /** Numbers (digits only) whose calls should be rejected before they ring. */
    @PluginMethod
    public void setBlockedNumbers(PluginCall call) {
        JSArray numbers = call.getArray("numbers", new JSArray());
        Set<String> set = new HashSet<>();
        try {
            for (int i = 0; i < numbers.length(); i++) set.add(ScamCallScreeningService.digits(numbers.getString(i)));
        } catch (JSONException e) {
            call.reject("numbers must be a list of strings");
            return;
        }
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        prefs.edit().putStringSet(BLOCKED, set).apply();
        JSObject out = new JSObject();
        out.put("count", set.size());
        call.resolve(out);
    }

    /** Asks Android to let Hunter's Shield screen calls (Android 10 and newer). */
    @PluginMethod
    public void requestScreening(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            JSObject out = new JSObject();
            out.put("granted", false);
            call.resolve(out);
            return;
        }
        RoleManager roles = (RoleManager) getContext().getSystemService(Context.ROLE_SERVICE);
        if (roles == null || !roles.isRoleAvailable(RoleManager.ROLE_CALL_SCREENING)) {
            JSObject out = new JSObject();
            out.put("granted", false);
            call.resolve(out);
            return;
        }
        if (roles.isRoleHeld(RoleManager.ROLE_CALL_SCREENING)) {
            JSObject out = new JSObject();
            out.put("granted", true);
            call.resolve(out);
            return;
        }
        Intent intent = roles.createRequestRoleIntent(RoleManager.ROLE_CALL_SCREENING);
        startActivityForResult(call, intent, "onScreeningResult");
    }

    @ActivityCallback
    private void onScreeningResult(PluginCall call, ActivityResult result) {
        boolean granted = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            RoleManager roles = (RoleManager) getContext().getSystemService(Context.ROLE_SERVICE);
            granted = roles != null && roles.isRoleHeld(RoleManager.ROLE_CALL_SCREENING);
        }
        JSObject out = new JSObject();
        out.put("granted", granted);
        call.resolve(out);
    }
}
