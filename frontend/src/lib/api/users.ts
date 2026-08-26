import { apiFetch } from "./client";

export const getImportJob = async (jobId: string) => {
	return apiFetch<{
		status: string;
		result?: { created: number; updated: number };
		errors?: string[];
	}>(`/api/v1/users/import/jobs/${jobId}`);
};

export const getExportJob = async (jobId: string) => {
	const res = await fetch(`/api/v1/users/export/jobs/${jobId}`);
	if (!res.ok) {
		throw new Error("Export job fetch failed");
	}
	const contentType = res.headers.get("Content-Type") ?? "";
	if (contentType.includes("text/csv")) {
		const csvBlob = await res.blob();
		return { status: "completed" as const, csvBlob };
	}
	const json = await res.json();
	return {
		status: json.data?.status as string,
		csvBlob: new Blob(),
		errors: json.data?.errors as string[] | undefined,
	};
};
