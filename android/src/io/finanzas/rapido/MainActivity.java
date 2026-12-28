package io.finanzas.rapido;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.appwidget.AppWidgetManager;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup.LayoutParams;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Switch;
import android.widget.TextView;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;

/** Única pantalla: permisos, widget, pagos detectados y de qué apps se leen. */
public class MainActivity extends Activity {
    private LinearLayout page;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setPadding(dp(16), dp(24), dp(16), dp(32));
        final ScrollView scroll = new ScrollView(this);
        scroll.addView(page);
        scroll.setOnApplyWindowInsetsListener((v, in) -> {
            v.setPadding(0, in.getSystemWindowInsetTop(), 0, in.getSystemWindowInsetBottom());
            return in;
        });
        setContentView(scroll);
    }

    @Override
    protected void onResume() {
        super.onResume();
        draw();
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        // Si Android ya no pregunta, se abre la pantalla de ajustes de la app.
        if (results.length > 0 && results[0] != PackageManager.PERMISSION_GRANTED
            && !shouldShowRequestPermissionRationale(names[0]))
            go(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
        draw();
    }

    private void draw() {
        final Store store = new Store(this);
        final NotificationManager nm = getSystemService(NotificationManager.class);
        boolean reads = nm.isNotificationListenerAccessGranted(new ComponentName(this, PaymentListener.class));
        page.removeAllViews();
        text(page, "Finanzas rápido", 26, R.color.text, true);
        text(page, "El widget y los avisos de pago de Finanzas. Esta app no tiene acceso a Internet: solo pasa los pagos a Finanzas, en este móvil.",
            14, R.color.text2, false);

        LinearLayout c = card("Leer los avisos de pago");
        if (reads) text(c, "Activado. Cuando pagues, te preguntará si quieres apuntarlo.", 14, R.color.text2, false);
        else {
            text(c, "Permite que «Finanzas rápido» lea las notificaciones para detectar los pagos. Solo guarda la cantidad y el comercio.",
                14, R.color.text2, false);
            button(c, "Dar permiso", true, () -> go(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)));
            if (Build.VERSION.SDK_INT >= 33) {
                text(c, "Si Android dice que es un «ajuste restringido»: abre la información de la app, pulsa ⋮ arriba, elige "
                    + "«Permitir ajustes restringidos» y vuelve a dar permiso.", 13, R.color.text2, false);
                button(c, "Información de la app", false, () ->
                        go(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null))));
            }
        }

        if (!nm.areNotificationsEnabled()) {
            c = card("Avisarte al momento");
            text(c, "Permite las notificaciones para ver «¿Apuntar 12,50 € en Mercadona?» al pagar. Sin ellas, los pagos solo se verán en el widget.",
                14, R.color.text2, false);
            button(c, "Permitir notificaciones", true, () -> {
                    if (Build.VERSION.SDK_INT >= 33) requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, 1);
                    else go(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
            });
        }

        final AppWidgetManager wm = AppWidgetManager.getInstance(this);
        final ComponentName widget = new ComponentName(this, QuickWidget.class);
        c = card("Widget");
        boolean placed = wm.getAppWidgetIds(widget).length > 0;
        text(c, placed ? "Ya lo tienes en la pantalla de inicio." : "Añade un gasto desde la pantalla de inicio.", 14, R.color.text2, false);
        if (!placed && wm.isRequestPinAppWidgetSupported()) button(c, "Poner el widget", true,
            () -> wm.requestPinAppWidget(widget, null, null));

        List<Store.Item> items = store.items();
        int pending = store.pending().size();
        c = card("Pagos detectados");
        if (items.isEmpty()) text(c, "Todavía ninguno.", 14, R.color.text2, false);
        SimpleDateFormat day = new SimpleDateFormat("d MMM, HH:mm", new Locale("es", "ES"));
        for (int i = items.size() - 1; i >= Math.max(0, items.size() - 15); i--) {
            Store.Item it = items.get(i);
            text(c, Links.euros(it.cents) + (it.place.isEmpty() ? "" : " · " + it.place), 15, R.color.text, true);
            text(c, day.format(new Date(it.t)) + (it.sent ? " · enviado a Finanzas" : " · por apuntar"), 13, R.color.text2, false);
        }
        if (pending > 0) button(c, pending == 1 ? "Apuntar 1 pago" : "Apuntar " + pending + " pagos", true,
            () -> startActivity(OpenActivity.intent(this, OpenActivity.PENDING)));
        if (items.size() > pending) button(c, "Volver a enviar los últimos 30 días", false,
            () -> startActivity(OpenActivity.intent(this, OpenActivity.ALL)));

        c = card("De qué apps se leen");
        text(c, "Aquí aparecen las apps que avisan de alguna cantidad en euros. Activa solo tu banco y con lo que pagas.",
            14, R.color.text2, false);
        Map<String, String> apps = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        for (String pkg : store.seenApps()) apps.put(name(pkg) + "\n" + pkg, pkg);
        for (final Map.Entry<String, String> a : apps.entrySet()) {
            Switch s = new Switch(this);
            s.setText(a.getKey().split("\n")[0]);
            s.setTextSize(16);
            s.setTextColor(getColor(R.color.text));
            s.setMinHeight(dp(48));
            s.setChecked(store.enabled(a.getValue()));
            s.setOnCheckedChangeListener((b, on) -> store.setEnabled(a.getValue(), on));
            c.addView(s, new LinearLayout.LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
        }
        if (apps.isEmpty()) text(c, "Todavía ninguna. Haz un pago y vuelve aquí.", 14, R.color.text, false);
    }

    private String name(String pkg) {
        PackageManager pm = getPackageManager();
        try {
            return pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString();
        } catch (PackageManager.NameNotFoundException e) {
            return pkg;
        }
    }

    private void go(Intent i) {
        try {
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            startActivity(new Intent(Settings.ACTION_SETTINGS));
        }
    }

    private int dp(int n) {
        return Math.round(n * getResources().getDisplayMetrics().density);
    }

    private LinearLayout card(String title) {
        LinearLayout c = new LinearLayout(this);
        c.setOrientation(LinearLayout.VERTICAL);
        c.setBackgroundResource(R.drawable.w_card);
        c.setPadding(dp(16), dp(10), dp(16), dp(16));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(14);
        page.addView(c, lp);
        text(c, title, 17, R.color.text, true);
        return c;
    }

    private void text(LinearLayout to, String s, int sp, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(getColor(color));
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setPadding(0, dp(bold ? 6 : 2), 0, dp(2));
        to.addView(t);
    }

    private void button(LinearLayout to, String s, boolean main, final Runnable run) {
        Button b = new Button(this);
        b.setAllCaps(false);
        b.setStateListAnimator(null);
        b.setText(s);
        b.setTextSize(16);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setGravity(Gravity.CENTER);
        b.setTextColor(getColor(main ? android.R.color.white : R.color.accent));
        b.setBackgroundResource(main ? R.drawable.w_add : R.drawable.w_pending);
        b.setMinHeight(dp(48));
        b.setOnClickListener(v -> run.run());
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(10);
        to.addView(b, lp);
    }
}
