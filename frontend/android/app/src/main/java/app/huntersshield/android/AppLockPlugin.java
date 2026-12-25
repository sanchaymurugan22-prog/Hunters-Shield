package app.huntersshield.android;

import android.content.pm.PackageManager;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.Build;
import android.os.CancellationSignal;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.concurrent.Executor;

/**
 * AppLock: opens Hunter's Shield with the phone's fingerprint or face.
 * Android shows its own box and only tells us yes or no. The fingerprint never reaches the app.
 */
@CapacitorPlugin(name = "AppLock")
public class AppLockPlugin extends Plugin {

    @PluginMethod
    public void available(PluginCall call) {
        JSObject out = new JSObject();
        out.put("available", canAsk());
        call.resolve(out);
    }

    @SuppressWarnings("deprecation")
    private boolean canAsk() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return false;
        if (Build.VERSION.SDK_INT == Build.VERSION_CODES.P) {
            return getContext().getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT);
        }
        BiometricManager manager = getContext().getSystemService(BiometricManager.class);
        if (manager == null) return false;
        int answer = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
            ? manager.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK)
            : manager.canAuthenticate();
        return answer == BiometricManager.BIOMETRIC_SUCCESS;
    }

    @PluginMethod
    public void ask(PluginCall call) {
        if (!canAsk()) {
            answer(call, false);
            return;
        }
        getActivity().runOnUiThread(() -> show(call));
    }

    private void show(PluginCall call) {
        final boolean[] told = { false };
        final Executor executor = getActivity().getMainExecutor();
        BiometricPrompt prompt = new BiometricPrompt.Builder(getActivity())
            .setTitle(call.getString("title", "Hunter's Shield"))
            .setNegativeButton(call.getString("cancel", "Use PIN"), executor, (dialog, which) -> {
                if (!told[0]) answer(call, false);
                told[0] = true;
            })
            .build();
        prompt.authenticate(
            new CancellationSignal(),
            executor,
            new BiometricPrompt.AuthenticationCallback() {
                @Override
                public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                    if (!told[0]) answer(call, true);
                    told[0] = true;
                }

                @Override
                public void onAuthenticationError(int code, CharSequence message) {
                    if (!told[0]) answer(call, false);
                    told[0] = true;
                }
            }
        );
    }

    private void answer(PluginCall call, boolean ok) {
        JSObject out = new JSObject();
        out.put("ok", ok);
        call.resolve(out);
    }
}
