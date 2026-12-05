import { Button } from "@heroui/react";
import { useState } from "react";
import ChevronDown from "~icons/gravity-ui/chevron-down";
import ChevronUp from "~icons/gravity-ui/chevron-up";
import { SidebarSection } from "@/components/leaderboard/SidebarSection.tsx";

export function SortableSection<T>({
	data,
	title,
	sortBy,
	renderItem,
	keyExtractor,
	headerContent,
}: SortableSectionProps<T>) {
	const [sortAscending, setSortAscending] = useState(true);

	if (data.length === 0 && !headerContent) {
		return null;
	}

	const sortedData = data.toSorted((a, b) => {
		const aValue = sortBy(a);
		const bValue = sortBy(b);
		return sortAscending ? aValue - bValue : bValue - aValue;
	});

	function toggleSort() {
		setSortAscending((previousValue) => !previousValue);
	}

	const sortButton =
		data.length > 0 ? (
			<Button
				aria-label={`Sort ${sortAscending ? "descending" : "ascending"}`}
				onPress={toggleSort}
				size="sm"
				variant="ghost"
			>
				{sortAscending ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
				{sortAscending ? "Asc" : "Desc"}
			</Button>
		) : null;

	return (
		<SidebarSection title={title} titleAction={sortButton}>
			<div className="flex flex-col gap-4">
				{headerContent}
				{sortedData.map((item) => (
					<div key={keyExtractor(item)}>{renderItem(item)}</div>
				))}
			</div>
		</SidebarSection>
	);
}

interface SortableSectionProps<T> {
	data: T[];
	title: string;
	sortBy: (item: T) => number;
	renderItem: (item: T) => React.ReactNode;
	keyExtractor: (item: T) => string;
	headerContent?: React.ReactNode;
}
