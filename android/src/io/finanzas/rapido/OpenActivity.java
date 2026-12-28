package io.finanzas.rapido;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;

import java.util.ArrayList;
import java.util.List;

/** Pasarela invisible entre un toque (widget o aviso) y la ventanita. Los pagos siguen pendientes hasta revisarlos allí. */
public class OpenActivity extends Activity {
    private static final String WHAT = "what";
    static final long NEW = 0, PENDING = -1; // o la hora que identifica un pago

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
        if (what != NEW) for (Store.Item it : store.pending())
            if (what == PENDING || it.t == what) send.add(it);
        // Si hay demasiados para un enlace, van primero los más antiguos; el resto sigue pendiente.
        if (send.size() > Links.MAX) send = send.subList(0, Links.MAX);
        Links.open(this, QuickActivity.class, send.isEmpty() ? null : Links.payments(store, send));
        finish();
    }
}
