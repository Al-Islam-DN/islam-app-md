package com.alislammd.imanfitnesss;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

import com.google.firebase.messaging.FirebaseMessaging;

/**
 * Runs after reboot (RECEIVE_BOOT_COMPLETED, matching the Play AAB).
 *
 * Honest scope: there is no native Athan schedule store yet, so this
 * does not fake alarm rescheduling. It refreshes/stores the FCM token
 * so push delivery keeps working after a restart. Native exact-alarm
 * Athan scheduling is a documented next step in ANDROID.md.
 */
public class BootReceiver extends BroadcastReceiver {

    private static final String TAG = "ImanFitnessBoot";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || !Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) {
            return;
        }
        ImanFirebaseMessagingService.ensureChannel(context);
        FirebaseMessaging.getInstance().getToken()
                .addOnSuccessListener(token -> PushTokenStore.save(context, token))
                .addOnFailureListener(e ->
                        Log.w(TAG, "FCM token refresh after boot failed."));
    }
}
