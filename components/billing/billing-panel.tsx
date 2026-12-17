"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  DoorOpen,
  FileText,
  MessageCircle,
  Printer,
  ReceiptIndianRupee,
  Undo2,
} from "lucide-react";
import { useDemoData } from "@/components/providers/demo-data-provider";
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui/kit";
import { buildBill } from "@/lib/billing";
import { dayOfStay } from "@/lib/clinical";
import { followUpMessage, whatsappLink } from "@/lib/whatsapp";
import { cn, formatDate, inr } from "@/lib/utils";

/** Clipboard API needs a secure context; the demo often runs on plain http. */
function legacyCopy(text: string): boolean {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();

  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(area);
  }
}

function selectPreview(patientId: string) {
  const node = document.getElementById(`wa-preview-${patientId}`);
  if (!node) return;

  const range = document.createRange();
  range.selectNodeContents(node);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

export function BillingPanel({ onOpenRooms }: { onOpenRooms: () => void }) {
  const { data, requestDischarge, cancelDischarge, completeDischarge } = useDemoData();
  const today = new Date().toISOString().slice(0, 10);

  const pending = data.patients.filter(
    (patient) => patient.status === "inpatient" && patient.dischargePending,
  );
  const inpatients = data.patients.filter((patient) => patient.status === "inpatient");
  const discharged = useMemo(
    () =>
      data.patients
        .filter((patient) => patient.status === "discharged")
        .sort((a, b) => (b.dischargedOn ?? "").localeCompare(a.dischargedOn ?? "")),
    [data.patients],
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyBlockedId, setCopyBlockedId] = useState<string | null>(null);

  const selected =
    inpatients.find((patient) => patient.id === selectedId) ?? pending[0] ?? inpatients[0];
  const bill = selected ? buildBill(data, selected, today) : null;
  const room = selected ? data.rooms.find((candidate) => candidate.id === selected.roomId) : null;
  const stay = selected ? dayOfStay(selected, today) : null;

  async function copyMessage(patientId: string, text: string) {
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      copied = legacyCopy(text);
    }

    if (!copied) {
      selectPreview(patientId);
      setCopyBlockedId(patientId);
      return;
    }

    setCopyBlockedId(null);
    setCopiedId(patientId);
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="Discharge queue"
          subtitle="Patients marked for discharge — settle the bill and free the bed"
          icon={ReceiptIndianRupee}
          action={<Badge tone={pending.length > 0 ? "clay" : "moss"}>{pending.length} pending</Badge>}
        />
        {pending.length === 0 ? (
          <div className="space-y-3 p-5">
            <EmptyState message="No pending discharges. Open an occupied room and initiate one." />
            <button
              type="button"
              onClick={onOpenRooms}
              className="inline-flex items-center gap-1 rounded-lg border border-sand-300 bg-white px-3 py-1.5 text-[11px] font-medium text-ink-soft transition hover:bg-sand-50"
            >
              <DoorOpen className="size-3" />
              Open the room grid
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-sand-200/70">
            {pending.map((patient) => {
              const patientRoom = data.rooms.find((candidate) => candidate.id === patient.roomId);
              const patientBill = buildBill(data, patient, today);
              const patientStay = dayOfStay(patient, today);
              return (
                <li
                  key={patient.id}
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-3 px-5 py-3.5",
                    selected?.id === patient.id && "bg-amber-50/70",
                  )}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">
                      {patient.name}
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800 ring-1 ring-amber-300">
                        Discharge pending
                      </span>
                    </p>
                    <p className="text-[11px] text-ink-soft/70">
                      Room {patientRoom?.number ?? "—"} · Day {patientStay.day}
                      {patientStay.total ? ` of ${patientStay.total}` : ""} · since{" "}
                      {formatDate(patient.admittedOn)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-display text-lg font-semibold tabular-nums text-ink">
                      {inr(patientBill.total)}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedId(patient.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-sand-300 bg-white px-2.5 py-1 text-[11px] font-medium text-ink-soft transition hover:bg-sand-50"
                    >
                      <FileText className="size-3" />
                      Preview bill
                    </button>
                  </div>

                  {copiedId === patient.id ? (
                    <p className="mt-2 rounded-lg bg-moss-50 px-3 py-1.5 text-[10px] text-moss-700 ring-1 ring-moss-200">
                      Copied to clipboard — paste it into WhatsApp.
                    </p>
                  ) : null}

                  {copyBlockedId === patient.id ? (
                    <p className="mt-2 rounded-lg bg-amber-50 px-3 py-1.5 text-[10px] text-amber-800 ring-1 ring-amber-200">
                      This browser blocked clipboard access — the message is selected, press
                      Ctrl/⌘ + C to copy it.
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader
          title="Final invoice"
          subtitle="Auto-computed from the live room, therapy and diet records"
          icon={FileText}
          action={
            <label className="flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-ink-soft/55">
              Patient
              <select
                value={selected?.id ?? ""}
                onChange={(event) => setSelectedId(event.target.value)}
                className="rounded-lg border border-sand-300 bg-white px-2 py-1 text-xs font-normal normal-case tracking-normal text-ink outline-none focus:border-moss-500"
              >
                {inpatients.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.name}
                  </option>
                ))}
              </select>
            </label>
          }
        />

        {!selected || !bill || !stay ? (
          <div className="p-5">
            <EmptyState message="No active inpatient to bill." />
          </div>
        ) : (
          <>
            <div className="p-5">
              <div
                id="invoice-print"
                className="rounded-xl border border-sand-300 bg-white p-5 text-ink"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand-200 pb-3">
                  <div>
                    <p className="font-display text-lg font-semibold tracking-tight">
                      Sattva Naturopathy Hospital
                    </p>
                    <p className="text-[10px] uppercase tracking-[0.14em] text-ink-soft/60">
                      Panchakarma & wellness · Final invoice
                    </p>
                  </div>
                  <div className="text-right text-[11px] text-ink-soft/75">
                    <p>Invoice #{selected.id.replace(/^pat-/, "INV-").toUpperCase()}</p>
                    <p>Date {formatDate(today)}</p>
                  </div>
                </div>

                <div className="grid gap-2 border-b border-sand-200 py-3 text-[11px] sm:grid-cols-3">
                  <p>
                    <span className="block text-[9px] uppercase tracking-[0.12em] text-ink-soft/55">
                      Patient
                    </span>
                    {selected.name} · {selected.age} yrs
                  </p>
                  <p>
                    <span className="block text-[9px] uppercase tracking-[0.12em] text-ink-soft/55">
                      Room
                    </span>
                    {room ? `Room ${room.number} · ${room.name}` : "—"}
                  </p>
                  <p>
                    <span className="block text-[9px] uppercase tracking-[0.12em] text-ink-soft/55">
                      Stay
                    </span>
                    Day {stay.day}
                    {stay.total ? ` of ${stay.total}` : ""} · since {formatDate(selected.admittedOn)}
                  </p>
                </div>

                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="text-left text-[9px] uppercase tracking-[0.12em] text-ink-soft/55">
                      <th className="py-2">Item</th>
                      <th className="py-2">Basis</th>
                      <th className="py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bill.lines.map((line) => (
                      <tr key={line.label} className="border-t border-sand-200/70">
                        <td className="py-2 font-medium">{line.label}</td>
                        <td className="py-2 text-ink-soft/75">{line.detail}</td>
                        <td className="py-2 text-right tabular-nums">{inr(line.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-ink/20">
                      <td className="py-2.5 font-semibold" colSpan={2}>
                        Grand total
                      </td>
                      <td className="py-2.5 text-right font-display text-base font-semibold tabular-nums">
                        {inr(bill.total)}
                      </td>
                    </tr>
                  </tfoot>
                </table>

                <p className="mt-3 border-t border-sand-200 pt-2 text-[9px] text-ink-soft/55">
                  Room rent billed per night · therapies billed per session · diet billed per meal
                  item. Thank you for choosing Sattva.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-sand-200/70 px-5 py-3.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 bg-white px-3 py-1.5 text-[11px] font-medium text-ink-soft transition hover:bg-sand-50"
              >
                <Printer className="size-3" />
                Print / Save PDF
              </button>

              {selected.dischargePending ? (
                <>
                  <button
                    type="button"
                    onClick={() => completeDischarge(selected.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-moss-800 px-3 py-1.5 text-[11px] font-medium text-moss-50 transition hover:bg-moss-700"
                  >
                    <Check className="size-3" />
                    Confirm settlement & discharge
                  </button>
                  <button
                    type="button"
                    onClick={() => cancelDischarge(selected.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 bg-white px-3 py-1.5 text-[11px] font-medium text-ink-soft transition hover:bg-sand-50"
                  >
                    <Undo2 className="size-3" />
                    Undo pending discharge
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => requestDischarge(selected.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-moss-800 px-3 py-1.5 text-[11px] font-medium text-moss-50 transition hover:bg-moss-700"
                >
                  <ReceiptIndianRupee className="size-3" />
                  Initiate discharge
                </button>
              )}
            </div>
          </>
        )}
      </Card>

      <Card>
        <CardHeader
          title="Discharged & follow-up"
          subtitle="Send a warm WhatsApp check-in — the home diet plan continues"
          icon={MessageCircle}
          action={<Badge tone="sand">{discharged.length} recent</Badge>}
        />
        {discharged.length === 0 ? (
          <div className="p-5">
            <EmptyState message="No discharged patients yet." />
          </div>
        ) : (
          <ul className="divide-y divide-sand-200/70">
            {discharged.map((patient) => {
              const message = followUpMessage(patient);
              return (
                <li key={patient.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{patient.name}</p>
                      <p className="text-[11px] text-ink-soft/70">
                        {patient.dischargedFromRoom ? `Room ${patient.dischargedFromRoom} · ` : ""}
                        Discharged {patient.dischargedOn ? formatDate(patient.dischargedOn) : "—"} ·{" "}
                        {patient.phone}
                      </p>
                    </div>
                    {typeof patient.settledAmount === "number" ? (
                      <p className="text-right">
                        <span className="block font-display text-base font-semibold tabular-nums text-ink">
                          {inr(patient.settledAmount)}
                        </span>
                        <span className="block text-[9px] uppercase tracking-[0.12em] text-ink-soft/55">
                          settled
                        </span>
                      </p>
                    ) : null}
                  </div>

                  <p
                    id={`wa-preview-${patient.id}`}
                    className="mt-2.5 whitespace-pre-line rounded-lg bg-moss-50/70 px-3 py-2 text-[11px] leading-relaxed text-ink-soft ring-1 ring-moss-100"
                  >
                    {message}
                  </p>

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <a
                      href={whatsappLink(patient, message)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-moss-800 px-3 py-1.5 text-[11px] font-medium text-moss-50 transition hover:bg-moss-700"
                    >
                      <MessageCircle className="size-3" />
                      Click to WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => copyMessage(patient.id, message)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 bg-white px-3 py-1.5 text-[11px] font-medium text-ink-soft transition hover:bg-sand-50"
                    >
                      {copiedId === patient.id ? (
                        <>
                          <Check className="size-3 text-moss-700" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="size-3" />
                          Copy message
                        </>
                      )}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
