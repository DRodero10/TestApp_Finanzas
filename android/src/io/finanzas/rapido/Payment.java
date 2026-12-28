package io.finanzas.rapido;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Un pago entendido a partir del texto de una notificación. Sin nada de Android, para poder probarlo aparte. */
final class Payment {
    final long cents;
    final String place;

    private Payment(long cents, String place) {
        this.cents = cents;
        this.place = place;
    }

    private static final int FLAGS = Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE;
    private static final String NUM = "(\\d{1,3}(?:[.,]\\d{3})+|\\d{1,7})(?:[.,](\\d{1,2}))?";
    private static final Pattern AMOUNT = Pattern.compile(
        "(?:(?:€|\\bEUR)\\s?" + NUM + "(?![\\d.,]*\\d))|(?:(?<![\\d.,*])" + NUM + "\\s?(?:€|EUR(?:OS?)?\\b))", FLAGS);
    /** Lo que dice el aviso cuando ha habido un pago. */
    private static final Pattern PAID = Pattern.compile(
        "\\b(pago|pagos|pagado|pagaste|compra|compraste|cargo|gastado|gastaste|adeudo|recibo|tarjeta|paid|payment|spent|purchase|card)\\b", FLAGS);
    /** Dinero que entra, pagos que no salieron adelante, publicidad y códigos de seguridad. */
    private static final Pattern NOT_PAID = Pattern.compile(
        "\\b(recibido|has recibido|te ha enviado|te han enviado|ingreso|abono|devoluci[oó]n|reembolso|n[oó]mina|denegad[oa]|rechazad[oa]|"
        + "cancelad[oa]|no se ha podido|c[oó]digo|clave|contrase[nñ]a|autoriza|autorizar|confirma|confirmar|solicita|solicitud|pr[oó]ximo|"
        + "oferta|descuento|cashback|gana|consigue|hasta|desde solo|pr[eé]stamo|received|refund|declined|code)(?![\\p{L}])", FLAGS);
    private static final Pattern BALANCE = Pattern.compile("(saldo|disponible|balance|l[ií]mite)[^.;]{0,20}$", FLAGS);
    private static final Pattern PLACE = Pattern.compile(
        "(?:\\ben|\\bat|\\bcomercio:?)\\s+(.+?)(?=\\s+(?:con|el|a las|desde|por|with|on|using|de tu|de la|mediante|realizad[oa])\\b|\\s+tarj|\\s*[*•]|[,;(]|\\.(?:\\s|$)|$)", FLAGS);
    /** Títulos que no son el nombre de un comercio. */
    private static final Pattern VAGUE_TITLE = Pattern.compile(
        "\\b(pago|compra|cargo|tarjeta|movimiento|operaci[oó]n|aviso|alerta|notificaci[oó]n|banco|bank|wallet|pay|cuenta|payment|gasto|recibo|has|tu|nuevo|nueva)\\b", FLAGS);

    /**
     * @param trusted la app solo avisa de pagos (Google Wallet, por ejemplo), así que no hace falta que el texto lo diga
     * @return el pago, o null si el aviso no lo es
     */
    static Payment parse(String title, String text, boolean trusted) {
        String head = clean(title), body = clean(text), all = (head + " . " + body).trim();
        if (NOT_PAID.matcher(all).find() || !(trusted || PAID.matcher(all).find())) return null;
        long cents = 0;
        Matcher m = AMOUNT.matcher(all);
        while (cents == 0 && m.find()) {
            if (BALANCE.matcher(all.substring(0, m.start())).find()) continue;
            boolean before = m.group(1) != null;
            cents = cents(m.group(before ? 1 : 3), m.group(before ? 2 : 4));
        }
        if (cents <= 0) return null;
        String place = place(body);
        if (place.isEmpty()) place = place(head);
        if (place.isEmpty() && !AMOUNT.matcher(head).find() && !VAGUE_TITLE.matcher(head).find()) place = head;
        return new Payment(cents, place.length() > 60 ? place.substring(0, 60) : place);
    }

    private static String place(String s) {
        Matcher m = PLACE.matcher(s);
        while (m.find()) {
            String p = m.group(1).trim();
            // «en tu cuenta», «en 3 plazos»… no son un comercio.
            if (!p.matches("(?iu)(tu|tus|la|el|su|cuenta|\\d).{0,60}") || p.matches("(?iu)(la|el) \\p{Lu}.*|\\d+ \\p{L}.*")) return p;
        }
        return "";
    }

    private static long cents(String whole, String dec) {
        long n = Long.parseLong(whole.replaceAll("[.,]", "")) * 100;
        if (dec != null) n += Long.parseLong(dec.length() == 1 ? dec + "0" : dec);
        return n;
    }

    private static String clean(String s) {
        return s == null ? "" : s.replaceAll("[\\s\\u00a0\\u202f\\p{Cf}]+", " ").trim();
    }
}
