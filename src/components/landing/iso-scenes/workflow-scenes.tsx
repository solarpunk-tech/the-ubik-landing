import type { WorkflowSlug } from "@/lib/workflows";
import { IsoLoop } from "./IsoLoop";
import * as supplierFollowups from "./wf/supplier-followups";
import * as shipmentDocuments from "./wf/shipment-documents";
import * as productionPlanning from "./wf/production-planning";
import * as packagingQuality from "./wf/packaging-quality";
import * as exportShipments from "./wf/export-shipments";
import * as productionReconciliation from "./wf/production-reconciliation";
import * as productionSheets from "./wf/production-sheets";
import * as replenishment from "./wf/replenishment";
import * as customerPlanning from "./wf/customer-planning";
import * as ceoControlPanel from "./wf/ceo-control-panel";
import * as csrMonitor from "./wf/csr-monitor";
import * as packagingSpecs from "./wf/packaging-specs";

type Scene = { WIDTH: number; HEIGHT: number; frame: (t: number) => string; STILL: number; LOOP: number };

/** One small isometric scene per workflow, drawn with the anatomy kit. Invented scenes, never customer data. */
const scenes: Record<WorkflowSlug, Scene> = {
  "supplier-followups": supplierFollowups,
  "shipment-documents": shipmentDocuments,
  "production-planning": productionPlanning,
  "packaging-quality": packagingQuality,
  "export-shipments": exportShipments,
  "production-reconciliation": productionReconciliation,
  "production-sheets": productionSheets,
  "replenishment": replenishment,
  "customer-planning": customerPlanning,
  "ceo-control-panel": ceoControlPanel,
  "csr-monitor": csrMonitor,
  "packaging-specs": packagingSpecs,
};

export function WorkflowScene({ slug, className }: { slug: WorkflowSlug; className?: string }) {
  const scene = scenes[slug];
  return <IsoLoop width={scene.WIDTH} height={scene.HEIGHT} frame={scene.frame} still={scene.STILL} loop={scene.LOOP} className={className} />;
}
