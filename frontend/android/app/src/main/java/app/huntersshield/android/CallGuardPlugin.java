package app.huntersshield.android;

import android.Manifest;
import android.app.role.RoleManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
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
 * - isOnCall: is a phone call going on right now (a strong scam signal for the Shield Score)
 * - endCall: end the call when Hunter Guardian stops a scam (Android may refuse on newer versions;
 *   the app then asks the person to hang up)
 * - setBlockedNumbers + requestScreening: reject calls from numbers on the Shared Scam List before
 *   they ring, through Android's call screening role
 * Putting a call on hold is only possible for the phone's dialer app, so CallGuard does not try.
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
