import { Button } from "@heroui/react";
import { Fragment, useState } from "react";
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
				// A ghost button has no box at rest: pulled out by its padding, its label ends on the card's text line
				className="-mr-3"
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
			{/* One grid for every row, so the values share a column and the chips after them start on one line */}
			<div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
				{headerContent}
				{sortedData.map((item) => (
					<Fragment key={keyExtractor(item)}>{renderItem(item)}</Fragment>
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
