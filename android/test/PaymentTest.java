package io.finanzas.rapido;

/** Pruebas sin dependencias: ./test.sh */
public class PaymentTest {
    static int bad;

    static void check(String title, String text, boolean trusted, String expected) {
        Payment p = Payment.parse(title, text, trusted);
        String got = p == null ? "-" : p.cents + "|" + p.place;
        if (!got.equals(expected)) { bad++; System.out.println("MAL «" + title + " / " + text + "» → " + got + " (esperado " + expected + ")"); }
    }

    public static void main(String[] a) {
        check("MERCADONA", "12,50 € con Visa •••• 1234", true, "1250|MERCADONA");
        check("Mercadona Valencia", "€3.20 with Mastercard ••1234", true, "320|Mercadona Valencia");
        check("Pago con tarjeta", "Has pagado 12,50 € en MERCADONA con tu tarjeta *1234", false, "1250|MERCADONA");
        check("BBVA", "Compra de 9,99EUR en AMAZON.ES el 12/12/2026 a las 18:30. Saldo disponible 1.200,50 €", false, "999|AMAZON.ES");
        check("Compra realizada", "Saldo: 1.200,50 €. Compra por 45 € en Zara", false, "4500|Zara");
        check("Santander", "Pago de 1.234,56 EUR en EL CORTE INGLES, tarjeta 4021", false, "123456|EL CORTE INGLES");
        check("Bar Pepe", "Pagaste 1,40\u00a0€", false, "140|Bar Pepe");
        check("Nuevo pago", "Pago de 8,50 € en 100 Montaditos.", false, "850|100 Montaditos");
        check("Recibo", "Cargo de 41,20 € en tu cuenta", false, "4120|");
        check("Bizum", "Has recibido 20,00 € de Ana", false, "-2000|Bizum de Ana");
        check("BBVA", "Has recibido un Bizum de 10,00 € de ANA G. L. por Cena", false, "-1000|Bizum de ANA G");
        check("Bizum recibido", "Ana García te ha enviado 7,50€. Concepto: cena en Zara", false, "-750|Bizum de Ana García");
        check("Bizum recibido", "10,00 EUR de María José Pérez", false, "-1000|Bizum de María José Pérez");
        check("Revolut", "Ana te ha enviado 10 €", false, "-1000|Ana");
        check("Has recibido un Bizum", "De Luis por 12 €", false, "-1200|Bizum de Luis");
        check("Banco", "Has recibido un bizum de Luis de 12,00 €. Saldo disponible 200,00 €", false, "-1200|Bizum de Luis");
        check("Transferencia recibida", "Has recibido una transferencia de 30,00 € de Ana Ruiz en tu cuenta", false, "-3000|Ana Ruiz");
        check("Abono por Bizum", "15,00 € en tu cuenta", false, "-1500|Bizum");
        check("Bizum", "Ana te ha solicitado 10,00 €", false, "-");
        check("Bizum", "Has recibido una solicitud de 10,00 € de Ana", false, "-");
        check("Bizum", "Has enviado 10,00 € a Ana", false, "-");
        check("Aviso", "Has recibido un cargo de 12,00 € en tu tarjeta", false, "-");
        check("Transferencia", "Has recibido una transferencia de 1.500 € de EMPRESA: nómina", false, "-");
        check("Zara", "Tu pago de 12 € ha sido recibido", false, "-");
        check("Devolución", "Has recibido una devolución de 20 € de Zara", false, "-");
        check("Nómina", "Ingreso de 1.500 € en tu cuenta", false, "-");
        check("Pago rechazado", "Pago denegado de 12,50 € en ZARA", false, "-");
        check("Código", "Usa el código 123456 para autorizar tu compra de 30 € en Zara", false, "-");
        check("Oferta", "Consigue 50 € con tu tarjeta", false, "-");
        check("Tienda", "Zapatillas a 30 €", false, "-");
        check("Pago", "Has pagado 12 USD en NY", false, "-");
        check(null, null, true, "-");
        System.out.println(bad == 0 ? "OK" : bad + " fallos");
        System.exit(bad == 0 ? 0 : 1);
    }
}
