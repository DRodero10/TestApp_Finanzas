package io.finanzas.rapido;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import java.util.regex.Pattern;

/**
 * Lee los avisos de las apps de pago elegidas. Del resto solo se mira si llevan una cantidad en euros, para poder ofrecer
 * esa app en la lista: su texto ni se guarda ni se usa.
 */
public class PaymentListener extends NotificationListenerService {
    private static final Pattern EUROS = Pattern.compile("(€|\\bEUR)\\s?\\d|\\d\\s?(€|EUR\\b)");

    /** Si Android lo tiene conectado ahora mismo: tener el permiso no basta (ver ListenerCheck). */
    static volatile boolean connected;

    @Override
    public void onListenerConnected() {
        connected = true;
        Notices.listenerOk(this);
    }

    @Override
    public void onListenerDisconnected() {
        connected = false;
    }

    @Override
    public void onDestroy() {
        connected = false;
        super.onDestroy();
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        String pkg = sbn.getPackageName();
        Notification n = sbn.getNotification();
        if (pkg.equals(getPackageName()) || n == null || (n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
        Bundle x = n.extras;
        String title = text(x, Notification.EXTRA_TITLE), body = text(x, Notification.EXTRA_BIG_TEXT);
        if (body.isEmpty()) body = text(x, Notification.EXTRA_TEXT);
        Store store = new Store(this);
        if (!EUROS.matcher(title + " " + body).find()) return;
        store.addSeenApp(pkg);
        if (!store.enabled(pkg)) return;
        Payment p = Payment.parse(title, body, Store.WALLETS.contains(pkg));
        Store.Item it = p == null ? null : store.add(pkg, p, sbn.getPostTime());
        if (it == null) return;
        Notices.show(this, it);
        QuickWidget.refresh(this);
    }

    private static String text(Bundle x, String key) {
        CharSequence s = x == null ? null : x.getCharSequence(key);
        return s == null ? "" : s.toString();
    }
}
