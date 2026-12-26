package com.portal.attendance.dto;

public record BatchIngestResult(
        int totalReceived,
        int totalPersisted,
        int batchCount,
        long elapsedNanos,
        double elapsedMs,
        boolean withinBudget
) {
    public static BatchIngestResult empty() {
        return new BatchIngestResult(0, 0, 0, 0L, 0.0, true);
    }
}
