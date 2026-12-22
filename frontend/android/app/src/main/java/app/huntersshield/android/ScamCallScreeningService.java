package app.huntersshield.android;

import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.telecom.Call;
import android.telecom.CallScreeningService;
import androidx.annotation.RequiresApi;
import java.util.HashSet;
import java.util.Set;

/**
 * Rejects incoming calls from numbers on the Shared Scam List before the phone rings.
 * Android only uses this once the person has given Hunter's Shield the call screening role.
 */
@RequiresApi(api = Build.VERSION_CODES.N)
public class ScamCallScreeningService extends CallScreeningService {

    static String digits(String number) {
        String d = number == null ? "" : number.replaceAll("[^0-9]", "");
        return d.length() > 10 ? d.substring(d.length() - 10) : d;
    }

    @Override
    public void onScreenCall(Call.Details details) {
        Uri handle = details.getHandle();
        String number = handle == null ? "" : digits(handle.getSchemeSpecificPart());
        Set<String> blocked = getSharedPreferences(CallGuardPlugin.PREFS, Context.MODE_PRIVATE)
            .getStringSet(CallGuardPlugin.BLOCKED, new HashSet<>());
        boolean isScam = !number.isEmpty() && blocked != null && blocked.contains(number);
        CallResponse.Builder response = new CallResponse.Builder();
        if (isScam) {
            response.setDisallowCall(true).setRejectCall(true).setSkipCallLog(false).setSkipNotification(false);
        }
        respondToCall(details, response.build());
    }
}
