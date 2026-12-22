import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  CircleDot,
  Clock3,
  Play,
  RotateCcw,
  ShieldCheck,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import {
  paymentScenarios,
  type EventTone,
  type PaymentScenarioId,
} from "../../data/demos";
import "./PaymentLab.css";

type RunPhase = "idle" | "loading" | "success" | "error";

interface TraceEvent {
  id: string;
  source: string;
  name: string;
  detail: string;
  tone: EventTone;
  time: string;
}

const formatTime = () =>
  new Intl.DateTimeFormat("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date());

const makeId = (prefix: string) => {
  const value = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
  return `${prefix}_${value.replaceAll("-", "").slice(0, 12)}`;
};

const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, milliseconds));

function EventIcon({ tone }: { tone: EventTone }) {
  if (tone === "success") return <CheckCircle2 aria-hidden="true" />;
  if (tone === "error") return <XCircle aria-hidden="true" />;
  if (tone === "warning") return <TriangleAlert aria-hidden="true" />;
  return <CircleDot aria-hidden="true" />;
}

export default function PaymentLab() {
  const [amount, setAmount] = useState("1499.00");
  const [concept, setConcept] = useState("Orden DEMO-2048");
  const [scenarioId, setScenarioId] = useState<PaymentScenarioId>("approved");
  const [phase, setPhase] = useState<RunPhase>("idle");
  const [statusMessage, setStatusMessage] = useState("Configura un escenario y ejecuta la operación.");
  const [events, setEvents] = useState<TraceEvent[]>([]);
  const [transactionId, setTransactionId] = useState("pay_pending");
  const [idempotencyKey, setIdempotencyKey] = useState("idem_demo_0001");
  const [touched, setTouched] = useState({ amount: false, concept: false });
  const activeRun = useRef(0);

  const amountError = useMemo(() => {
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return "El monto no es válido. Usa un número mayor a cero.";
    }
    if (numericAmount > 50000) {
      return "El laboratorio limita cada operación a $50,000 MXN. Reduce el monto.";
    }
    return "";
  }, [amount]);

  const conceptError = concept.trim().length < 3
    ? "El concepto es demasiado corto. Escribe al menos tres caracteres."
    : "";

  const scenario = paymentScenarios[scenarioId];
  const isLoading = phase === "loading";
  const requestBody = JSON.stringify(
    {
      amount: Number(amount) || 0,
      currency: "MXN",
      concept,
      scenario: scenarioId,
    },
    null,
    2,
  );

  useEffect(() => () => {
    activeRun.current += 1;
  }, []);

  const runSimulation = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched({ amount: true, concept: true });

    if (amountError || conceptError) {
      setPhase("error");
      setStatusMessage(amountError || conceptError);
      return;
    }

    const runId = activeRun.current + 1;
    activeRun.current = runId;
    const nextTransactionId = makeId("pay");
    const nextIdempotencyKey = makeId("idem");

    setEvents([]);
    setTransactionId(nextTransactionId);
    setIdempotencyKey(nextIdempotencyKey);
    setPhase("loading");
    setStatusMessage("Procesando la transacción a través de los servicios…");

    for (const [index, template] of scenario.events.entries()) {
      await wait(template.delay);
      if (activeRun.current !== runId) return;
      setEvents((current) => [
        ...current,
        {
          ...template,
          id: `${nextTransactionId}-${index}`,
          time: formatTime(),
        },
      ]);
    }

    if (activeRun.current !== runId) return;
    setPhase(scenario.finalState);
    setStatusMessage(scenario.finalMessage);
  };

  const resetSimulation = () => {
    activeRun.current += 1;
    setEvents([]);
    setTransactionId("pay_pending");
    setIdempotencyKey("idem_demo_0001");
    setPhase("idle");
    setStatusMessage("Configura un escenario y ejecuta la operación.");
    setTouched({ amount: false, concept: false });
  };

  return (
    <section className="payment-workbench" aria-label="Simulador de pagos">
      <header className="workbench-status">
        <div>
          <span className="status-label">Transacción</span>
          <strong>{transactionId}</strong>
        </div>
        <div className="run-status" data-state={phase} role="status" aria-live="polite">
          {phase === "loading" ? <span className="status-spinner" aria-hidden="true" /> : null}
          {phase === "success" ? <CheckCircle2 aria-hidden="true" /> : null}
          {phase === "error" ? <TriangleAlert aria-hidden="true" /> : null}
          {phase === "idle" ? <ShieldCheck aria-hidden="true" /> : null}
          <span>{statusMessage}</span>
        </div>
      </header>

      <div className="workbench-grid">
        <form className="payment-form" onSubmit={runSimulation} noValidate>
          <div className="form-heading">
            <h2>Crear intención de pago</h2>
            <p>Datos sintéticos. No ingreses tarjetas, cuentas ni información personal.</p>
          </div>

          <div className="field-group">
            <label htmlFor="payment-amount">Monto en MXN</label>
            <div className="amount-control" data-state={touched.amount && amountError ? "error" : amountError ? "idle" : "success"}>
              <span aria-hidden="true">$</span>
              <input
                id="payment-amount"
                name="amount"
                type="number"
                min="1"
                max="50000"
                step="0.01"
                inputMode="decimal"
                value={amount}
                onChange={(inputEvent) => setAmount(inputEvent.target.value)}
                onBlur={() => setTouched((current) => ({ ...current, amount: true }))}
                aria-invalid={Boolean(touched.amount && amountError)}
                aria-describedby="payment-amount-help"
                disabled={isLoading}
                required
              />
            </div>
            <p id="payment-amount-help" className="field-help" data-state={touched.amount && amountError ? "error" : "idle"}>
              {touched.amount && amountError ? amountError : "Límite del laboratorio: $50,000 MXN."}
            </p>
          </div>

          <div className="field-group">
            <label htmlFor="payment-concept">Concepto</label>
            <input
              id="payment-concept"
              className="text-control"
              name="concept"
              type="text"
              value={concept}
              onChange={(inputEvent) => setConcept(inputEvent.target.value)}
              onBlur={() => setTouched((current) => ({ ...current, concept: true }))}
              aria-invalid={Boolean(touched.concept && conceptError)}
              aria-describedby="payment-concept-help"
              disabled={isLoading}
              required
            />
            <p id="payment-concept-help" className="field-help" data-state={touched.concept && conceptError ? "error" : "idle"}>
              {touched.concept && conceptError ? conceptError : "Referencia visible en la trazabilidad del demo."}
            </p>
          </div>

          <div className="field-group">
            <label htmlFor="payment-scenario">Escenario</label>
            <select
              id="payment-scenario"
              className="text-control"
              value={scenarioId}
              onChange={(inputEvent) => setScenarioId(inputEvent.target.value as PaymentScenarioId)}
              disabled={isLoading}
            >
              {Object.values(paymentScenarios).map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
            <p className="field-help">{scenario.description}</p>
          </div>

          <dl className="request-meta">
            <div><dt>Idempotency-Key</dt><dd>{idempotencyKey}</dd></div>
            <div><dt>Autenticación</dt><dd>Bearer demo.jwt</dd></div>
            <div><dt>Contrato</dt><dd>POST /api/v1/payments</dd></div>
          </dl>

          <div className="form-actions">
            <button className="lab-button lab-button--primary" type="submit" data-state={phase} disabled={isLoading}>
              {isLoading ? <span className="button-spinner" aria-hidden="true" /> : <Play aria-hidden="true" />}
              <span>{isLoading ? "Procesando" : "Ejecutar pago"}</span>
            </button>
            <button
              className="lab-button lab-button--secondary"
              type="button"
              onClick={resetSimulation}
              disabled={events.length === 0 && phase === "idle"}
            >
              <RotateCcw aria-hidden="true" />
              <span>Reiniciar</span>
            </button>
          </div>
        </form>

        <div className="event-console">
          <div className="console-heading">
            <div>
              <h2>Traza de eventos</h2>
              <p>{events.length} de {scenario.events.length} eventos procesados</p>
            </div>
            <span className="delivery-badge">at least once</span>
          </div>

          {events.length === 0 ? (
            <div className="trace-empty">
              <Clock3 aria-hidden="true" />
              <strong>Aún no hay eventos.</strong>
              <p>Ejecuta un escenario para observar el flujo entre servicios y sus compensaciones.</p>
            </div>
          ) : (
            <ol className="event-list">
              {events.map((traceEvent) => (
                <li key={traceEvent.id} data-tone={traceEvent.tone}>
                  <div className="event-marker"><EventIcon tone={traceEvent.tone} /></div>
                  <div className="event-copy">
                    <div className="event-line">
                      <span>{traceEvent.source}</span>
                      <time>{traceEvent.time}</time>
                    </div>
                    <strong>{traceEvent.name}</strong>
                    <p>{traceEvent.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      <div className="request-specimen">
        <span>Solicitud REST simulada</span>
        <pre><code>{`POST /api/v1/payments\nIdempotency-Key: ${idempotencyKey}\nAuthorization: Bearer demo.jwt\n\n${requestBody}`}</code></pre>
      </div>
    </section>
  );
}
