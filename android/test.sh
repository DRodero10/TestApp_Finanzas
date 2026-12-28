#!/usr/bin/env bash
# Prueba la lectura de avisos de pago. Solo necesita un JDK.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out/test
javac -encoding UTF-8 -d out/test src/io/finanzas/rapido/Payment.java test/PaymentTest.java
java -cp out/test io.finanzas.rapido.PaymentTest
