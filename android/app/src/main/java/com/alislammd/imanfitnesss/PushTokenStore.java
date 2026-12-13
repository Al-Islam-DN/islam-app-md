package com.alislammd.imanfitnesss;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Log;

/**
 * Stores the native FCM registration token on-device.
 *
 * The Lovable backend registers push devices through the authenticated
 * registerPushDevice server function (Supabase sign-in required), so the
 * native shell cannot register the token by itself without the user's
 * session. The token is kept here and exposed to the Lovable site only
 * (host-checked JS bridge in MainActivity) so the web app can register
 * it after sign-in. See ANDROID.md.
 */
final class PushTokenStore {

    private static final String TAG = "ImanFitnessPush";
    private static final String PREFS = "imanfitness_push";
    private static final String KEY_TOKEN = "fcm_token";
    private static final String KEY_UPDATED_AT = "fcm_token_updated_at";

    private PushTokenStore() {
    }

    static void save(Context context, String token) {
        if (token == null || token.isEmpty()) {
            return;
        }
        SharedPreferences prefs =
                context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        prefs.edit()
                .putString(KEY_TOKEN, token)
                .putLong(KEY_UPDATED_AT, System.currentTimeMillis())
                .apply();
        // Never log the token itself.
        Log.i(TAG, "FCM token stored locally for Lovable registration.");
    }

    static String get(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .getString(KEY_TOKEN, null);
    }
}
