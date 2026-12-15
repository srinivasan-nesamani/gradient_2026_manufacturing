/*
 * The Switchover page's leftover-stock card, from the last run of usecase.yaml (Studio API):
 * recommend_leftover_stock_reuse's accepted allocations. After a source line switches, its plant's usable old-part
 * surplus can cover another plant's batch that would otherwise stop in scenario 0, over a confirmed transfer route.
 *
 * Empty is a normal answer: the block only moves stock between plants (same-plant stock is already used), so it needs
 * transfer_routes in usecase.yaml, and only acts on a batch that would stop. The card says which of the two it is.
 */
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { isSummary, type LeftoverReuse } from "@/lib/api";
import { BoxesIcon } from "@/lib/icons";
import { Insight, TileIcon } from "./Dashboard";

const num = (v: number) => new Intl.NumberFormat("en").format(v);
const usd = (v: string | number) => `$${new Intl.NumberFormat("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(v))}`;

/** The recommendations list, also when the API sent a long list as a summary (its sample rows) */
export function reuseRows(out: Record<string, unknown> | undefined): { rows: LeftoverReuse[]; count: number } {
  const recs = out?.recommendations;
  if (isSummary(recs)) return { rows: recs.sample as LeftoverReuse[], count: recs.count };
  const rows = Array.isArray(recs) ? (recs as LeftoverReuse[]) : [];
  return { rows, count: typeof out?.count === "number" ? out.count : rows.length };
}

export function LiveLeftoverReuse({ out, routes }: { out: Record<string, unknown> | undefined; routes: number }) {
  const { rows, count } = reuseRows(out);
  const units = rows.reduce((t, r) => t + r.recommended_units, 0);
  const value = rows.reduce((t, r) => t + Number(r.reused_stock_value), 0);

  return (
    <Card>
      <CardHeader
        icon={<TileIcon icon={BoxesIcon} active={count > 0} />}
        title="Leftover stock reuse · recommend_leftover_stock_reuse"
        description={
          count > 0
            ? `${num(count)} transfers of ${num(units)} old-part units (${usd(value)} of stock that would otherwise be scrap), each covering a batch that would stop in scenario 0. Recommendations only: nothing is moved or re-planned.`
            : "Replays scenario 0 with the checked switch points and recommends moving one plant's usable old-part surplus to another plant's batch that would stop. Recommendations only: nothing is moved or re-planned."
        }
        titleAs="h3"
        action={<Badge tone={routes ? "info" : "neutral"}>{routes ? `${routes} transfer route${routes === 1 ? "" : "s"}` : "no transfer routes"}</Badge>}
      />
      <CardContent className="report__fill">
        {count > 0 ? (
          <table className="eco-table eco-table--compact">
            <thead>
              <tr>
                <th scope="col">Event</th>
                <th scope="col">Old part</th>
                <th scope="col">From</th>
                <th scope="col">To batch</th>
                <th scope="col">Release → arrival</th>
                <th scope="col" className="num">Units</th>
                <th scope="col" className="num">Value</th>
                <th scope="col" className="num">Surplus left</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.event_id}|${r.destination_line_id}|${r.destination_batch_no}`}>
                  <td className="mono">{r.event_id}</td>
                  <td className="mono">{r.old_part_id}</td>
                  <td className="mono small">{`${r.source_plant_id} · ${r.source_line_id}`}</td>
                  <td className="mono small" title={r.evidence.map((e) => `${e.source}:${e.id}`).join(", ")}>
                    {`${r.destination_plant_id} · ${r.destination_line_id} #${r.destination_batch_no}`}
                  </td>
                  <td className="mono small nowrap">{`${r.release_date.slice(5)} → ${r.arrival_date.slice(5)}`}</td>
                  <td className="num mono">{num(r.recommended_units)}</td>
                  <td className="num mono small">{usd(r.reused_stock_value)}</td>
                  <td className="num mono small">{num(r.remaining_surplus_units)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="small muted">
            {routes
              ? "No recommendation: with the checked switch points no batch stops in scenario 0, so there is no shortfall for surplus stock to cover."
              : "No recommendation: no transfer_routes are set on this step in usecase.yaml. Same-plant stock already covers its own lines, so the block only moves stock between plants over a confirmed route (from_plant_id, to_plant_id, transit_days)."}
          </p>
        )}
        {count > rows.length && <p className="small muted">{`Showing ${num(rows.length)} of ${num(count)}; the full list is in kpi.leftover_reuse_recommendations.`}</p>}
        <Insight>
          A transfer is kept only if the replay still runs every batch that ran before, the source plant keeps enough for its own remaining batches, and the whole shortfall arrives in time. Partial covers from several plants are not pooled.
        </Insight>
      </CardContent>
    </Card>
  );
}
