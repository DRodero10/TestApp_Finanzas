package io.finanzas.rapido;

import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Handler;
import android.os.Looper;
import android.service.notification.NotificationListenerService;

/**
 * Comprueba que el lector de avisos está en marcha. Algunos móviles (Xiaomi) cierran la app y no lo dejan volver a arrancar
 * aunque conserve el permiso: entonces se intenta reconectar y, si no se puede, se avisa. Todo en el hilo principal.
 */
final class ListenerCheck {
    /** Al abrir la app, Android puede tardar un poco en conectarlo por su cuenta. */
    private static final long GRACE = 3000, WAIT = 5000;
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static boolean running;

    static boolean allowed(Context c) {
        return c.getSystemService(NotificationManager.class).isNotificationListenerAccessGranted(component(c));
    }

    /** Si hay una comprobación o un intento en marcha. */
    static boolean running() {
        return running;
    }

    /** @param done se llama al terminar si ha habido que esperar o reconectar; puede ser null */
    static void run(Context context, Runnable done) {
        Context c = context.getApplicationContext();
        if (PaymentListener.connected || !allowed(c)) {
            Notices.listenerOk(c);
            return;
        }
        if (running) {
            // Ya hay un intento: quien pregunta se entera cuando acabe.
            if (done != null) MAIN.postDelayed(() -> follow(done), 500);
            return;
        }
        running = true;
        MAIN.postDelayed(() -> {
            if (PaymentListener.connected) {
                finish(c, done);
                return;
            }
            reconnect(c);
            MAIN.postDelayed(() -> finish(c, done), WAIT);
        }, GRACE);
    }

    private static void follow(Runnable done) {
        if (running) MAIN.postDelayed(() -> follow(done), 500);
        else done.run();
    }

    private static void finish(Context c, Runnable done) {
        running = false;
        if (PaymentListener.connected || !allowed(c)) Notices.listenerOk(c);
        else Notices.listenerDown(c);
        if (done != null) done.run();
    }

    /**
     * requestRebind() solo sirve si el lector se soltó con requestUnbind(). Apagar y encender el componente hace que Android
     * revise los lectores permitidos y conecte los que falten; el permiso se conserva.
     */
    private static void reconnect(Context c) {
        ComponentName name = component(c);
        PackageManager pm = c.getPackageManager();
        try {
            pm.setComponentEnabledSetting(name, PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
        } finally {
            pm.setComponentEnabledSetting(name, PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
        }
        try {
            NotificationListenerService.requestRebind(name);
        } catch (RuntimeException e) {
            // Sin permiso en este momento: finish() lo comprueba.
        }
    }

    private static ComponentName component(Context c) {
        return new ComponentName(c, PaymentListener.class);
    }
}
