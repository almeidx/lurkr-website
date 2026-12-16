import { DashboardPage, DashboardPageBody } from "@/modules/dashboard/dashboard-page.tsx";
import { ImportForm } from "@/modules/dashboard/import/import-form.tsx";
import { LurkrImportSection } from "@/modules/dashboard/import/lurkr-import-section.tsx";

export function ImportPage({ guildId }: { readonly guildId: string }) {
	return (
		<DashboardPage section="import">
			<DashboardPageBody>
				<ImportForm guildId={guildId} />
				<LurkrImportSection guildId={guildId} />
			</DashboardPageBody>
		</DashboardPage>
	);
}
