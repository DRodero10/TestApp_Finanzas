package io.finanzas.rapido;

import android.app.Activity;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;

import java.util.ArrayList;
import java.util.List;

/** Pasarela invisible entre un toque (widget o aviso) y la web app: marca lo que se envía y la abre. */
public class OpenActivity extends Activity {
    private static final String WHAT = "what";
    static final long NEW = 0, PENDING = -1, ALL = -2; // o la hora que identifica un pago

    static Intent intent(Context c, long what) {
        return new Intent(c, OpenActivity.class).setAction("abrir:" + what).putExtra(WHAT, what)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    }

    static PendingIntent pending(Context c, long what) {
        return PendingIntent.getActivity(c, 0, intent(c, what), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        long what = getIntent().getLongExtra(WHAT, NEW);
        Store store = new Store(this);
        List<Store.Item> send = new ArrayList<>();
        if (what != NEW) for (Store.Item it : store.items())
            if (what == ALL || (what == PENDING ? !it.sent : it.t == what)) send.add(it);
        // Si hay demasiados para un enlace, van primero los más antiguos; el resto sigue pendiente.
        if (send.size() > Links.MAX) send = what == ALL ? send.subList(send.size() - Links.MAX, send.size()) : send.subList(0, Links.MAX);
        Links.open(this, send.isEmpty() ? "#nuevo" : Links.payments(send));
        if (!send.isEmpty()) {
            store.markSent(send);
            NotificationManager nm = getSystemService(NotificationManager.class);
            for (Store.Item it : send) nm.cancel(Notices.id(it.t));
            QuickWidget.refresh(this);
        }
        finish();
    }
}
