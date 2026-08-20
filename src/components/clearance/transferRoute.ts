import type { ClearanceFileDetail, ClearanceTransferCandidate, TransferRouteMode } from "./types";

export function candidateLane(c: ClearanceTransferCandidate): "declaration" | "operations" | "finance" | "other" {
  const cat = (c.department_category || "").toLowerCase();
  if (cat === "declaration" || cat === "operations" || cat === "finance") return cat;
  const n = (c.department_name || "").toLowerCase();
  if (n.includes("declaration")) return "declaration";
  if (n.includes("operation")) return "operations";
  if (n.includes("finance")) return "finance";
  return "other";
}

export function lastIsRejectionReturn(file: ClearanceFileDetail) {
  const last = file.transfers[0];
  if (!last) return false;
  if (last.transfer_type === "Rejected") return true;
  return (last.description || "").trimStart().startsWith("Rejected:");
}

export function lastTransferFromOperations(file: ClearanceFileDetail) {
  return /operation/i.test(file.transfers[0]?.from_department_name || "");
}

export function filterCandidatesByRoute(
  candidates: ClearanceTransferCandidate[],
  mode: TransferRouteMode,
) {
  if (!mode) return candidates;
  return candidates.filter((c) => {
    const lane = candidateLane(c);
    if (mode === "declaration_staff") return !c.is_hod && lane === "declaration";
    if (mode === "operations_hod") return c.is_hod && lane === "operations";
    if (mode === "operations_staff") return !c.is_hod && lane === "operations";
    if (mode === "finance") return lane === "finance";
    return true;
  });
}

export function transferModalBlurb(file: ClearanceFileDetail, routeSplit: boolean) {
  const skip = Boolean(file.routing_policy?.skip_operations);
  const last = file.transfers[0];
  const rejected = lastIsRejectionReturn(file);
  const dept = file.status_department_type;

  if (routeSplit && dept === "Declaration") {
    const nextLane = skip ? "Finance" : "Operations HOD";
    if (rejected) {
      return `Staff rejected this file. Choose Route to: keep it with Declaration staff, or send it ${skip ? "directly " : ""}to ${nextLane}—then pick the person.`;
    }
    return `This file is with you. Choose Route to: reassign to Declaration staff, or send it ${skip ? "directly " : ""}to ${nextLane}—then pick the person.`;
  }
  if (routeSplit && dept === "Operation") {
    if (rejected) {
      return "Staff rejected this file. Choose Route to: keep it with Operations staff, or send it to Finance—then pick the person.";
    }
    return "This file is with you. Choose Route to: reassign to Operations staff, or send it to Finance—then pick the person.";
  }
  if (dept === "Declaration" && !last) {
    return "First assignment: send the file to a Declaration staff member.";
  }
  if (dept === "Operation") {
    return "First assignment: send the file to an Operations staff member.";
  }
  if (dept === "Finance") {
    return "Finance routing: send to Finance staff or Operations staff.";
  }
  return "Select who should receive this file next.";
}

export function submitToHodBlurb(file: ClearanceFileDetail) {
  const dept = file.status_department_type;
  if (dept === "Declaration") return "Send this file back to the Declaration HOD for review.";
  if (dept === "Operation") return "Send this file back to the Operations HOD for review.";
  if (dept === "Finance") return "Send this file back to the Finance HOD for review.";
  return "Send this file back to your department head for review.";
}
