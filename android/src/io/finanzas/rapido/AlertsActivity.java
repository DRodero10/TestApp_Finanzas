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
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.ScrollView;
import android.widget.Switch;
import android.widget.TextView;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;

/** Widget y avisos de pago: permisos, pagos detectados, de qué apps se leen y para qué se usa cada una. */
public class AlertsActivity extends Activity {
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
        PaymentListener.reconnect(this);
        draw();
        if (!PaymentListener.connected()) page.postDelayed(() -> {
            if (!isDestroyed()) draw();
        }, PaymentListener.WAIT + 200);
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
        boolean reads = PaymentListener.granted(this);
        page.removeAllViews();
        Button back = new Button(this, null, android.R.attr.borderlessButtonStyle);
        back.setAllCaps(false);
        back.setText("← Volver");
        back.setTextSize(16);
        back.setTextColor(getColor(R.color.accent));
        back.setMinHeight(dp(48));
        back.setOnClickListener(v -> finish());
        page.addView(back, new LinearLayout.LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT));
        text(page, "Widget y avisos de pago", 26, R.color.text, true);
        text(page, "Finanzas no tiene acceso a Internet: todo se queda en este móvil.", 14, R.color.text2, false);

        LinearLayout c = card("Leer los avisos de pago");
        if (reads && PaymentListener.broken(this)) {
            text(c, "Ahora mismo no está leyendo", 16, R.color.text, true);
            text(c, "Tiene permiso, pero el móvil la ha cerrado y no la deja volver a conectarse. Revisa los ajustes de aquí abajo y reinicia el móvil. "
                + "No quites el permiso: puede que luego no te deje darlo otra vez.", 14, R.color.text2, false);
        } else if (reads) text(c, PaymentListener.connected() ? "Activado. Cuando pagues, te preguntará si quieres apuntarlo." : "Conectando…",
            14, R.color.text2, false);
        else {
            text(c, "Permite que «Finanzas» lea las notificaciones para detectar los pagos y los Bizum que recibes. Solo guarda la cantidad y el comercio o quién lo envía.",
                14, R.color.text2, false);
            button(c, "Dar permiso", true, () -> go(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)));
            if (Build.VERSION.SDK_INT >= 33) {
                text(c, "Si Android dice que es un «ajuste restringido»: abre la información de la app, pulsa ⋮ arriba, elige "
                    + "«Permitir ajustes restringidos» y vuelve a dar permiso.", 13, R.color.text2, false);
                button(c, "Información de la app", false, () ->
                        go(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null))));
            }
        }

        if (reads) {
            boolean xiaomi = Build.MANUFACTURER.equalsIgnoreCase("Xiaomi");
            c = card("Que el móvil no la cierre");
            text(c, xiaomi ? "Xiaomi cierra las apps para ahorrar batería, y cerrada no detecta pagos. Activa «Inicio automático», pon la batería en "
                + "«Sin restricciones» y ponle el candado en la pantalla de apps recientes."
                : "Si el móvil la cierra para ahorrar batería, no detecta pagos. Pon su batería en «Sin restricciones».", 14, R.color.text2, false);
            if (xiaomi) button(c, "Inicio automático", false, () -> go(new Intent().setClassName("com.miui.securitycenter",
                "com.miui.permcenter.autostart.AutoStartManagementActivity")));
            button(c, "Batería", false, () ->
                    go(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null))));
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
            text(c, (it.cents < 0 ? "+" : "") + Links.euros(it.cents) + (it.place.isEmpty() ? "" : " · " + it.place), 15, R.color.text, true);
            text(c, day.format(new Date(it.t)) + (it.sent ? " · ya revisado" : " · por apuntar"), 13, R.color.text2, false);
        }
        if (pending > 0) button(c, pending == 1 ? "Apuntar 1 pago" : "Apuntar " + pending + " pagos", true,
            () -> startActivity(OpenActivity.intent(this, OpenActivity.PENDING)));

        c = card("De qué apps se leen");
        text(c, "Aquí aparecen las apps que avisan de alguna cantidad en euros. Activa solo tus bancos y con lo que pagas, y di para qué usas cada uno.",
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
            c.addView(s, new LinearLayout.LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
            LinearLayout use = useSelector(c, store, a.getValue(), a.getKey().split("\n")[0]);
            use.setVisibility(s.isChecked() ? View.VISIBLE : View.GONE);
            s.setOnCheckedChangeListener((b, on) -> {
                store.setEnabled(a.getValue(), on);
                use.setVisibility(on ? View.VISIBLE : View.GONE);
            });
        }
        if (apps.isEmpty()) text(c, "Todavía ninguna. Haz un pago y vuelve aquí.", 14, R.color.text, false);
    }

    /** «Úsala para»: tres botones de opción en fila. */
    private LinearLayout useSelector(LinearLayout to, Store store, String pkg, String app) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(0, 0, 0, dp(10));
        text(box, "Úsala para", 13, R.color.text2, false);
        RadioGroup group = new RadioGroup(this);
        group.setOrientation(LinearLayout.HORIZONTAL);
        String[] values = { "normal", "coche", "ahorros" }, labels = { "Gastos normales", "Coche", "Ahorros" };
        for (int i = 0; i < values.length; i++) {
            RadioButton r = new RadioButton(this);
            r.setId(View.generateViewId());
            r.setTag(values[i]);
            r.setText(labels[i]);
            r.setContentDescription(app + ": " + labels[i]);
            r.setTextSize(13);
            r.setGravity(Gravity.CENTER);
            r.setButtonDrawable(null);
            r.setMinHeight(dp(48));
            r.setMinimumHeight(dp(48));
            paint(r, store.use(pkg).equals(values[i]));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, LayoutParams.MATCH_PARENT, 1);
            if (i > 0) lp.setMarginStart(dp(6));
            group.addView(r, lp);
            if (store.use(pkg).equals(values[i])) group.check(r.getId());
        }
        group.setOnCheckedChangeListener((g, id) -> {
            for (int i = 0; i < g.getChildCount(); i++) {
                RadioButton r = (RadioButton) g.getChildAt(i);
                paint(r, r.getId() == id);
                if (r.getId() == id) store.setUse(pkg, (String) r.getTag());
            }
        });
        box.addView(group, new LinearLayout.LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
        to.addView(box, new LinearLayout.LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
        return box;
    }

    private void paint(RadioButton r, boolean on) {
        r.setBackgroundResource(on ? R.drawable.w_add : R.drawable.w_pending);
        r.setTextColor(getColor(on ? android.R.color.white : R.color.accent));
        r.setTypeface(on ? Typeface.DEFAULT_BOLD : Typeface.DEFAULT);
        r.setPadding(dp(4), dp(4), dp(4), dp(4));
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
        } catch (ActivityNotFoundException | SecurityException e) {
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
