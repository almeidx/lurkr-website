import { Alert } from "@heroui/react";
import { typographyVariants } from "@heroui/styles";
import { CatchBoundary } from "@tanstack/react-router";
import { type ComponentType, type ReactNode, Suspense, type SVGProps } from "react";

/** The heading of one of the profile's sections, with what the section is for and its action beside them. */
export function SectionHeader({ action, description, icon: Icon, title }: SectionHeaderProps) {
	return (
		<div className="flex flex-wrap items-center justify-between gap-3">
			<div>
				<div className="flex items-center gap-2">
					<Icon className="size-5 text-muted" />
					<h3 className={typographyVariants({ type: "h5" }).base()}>{title}</h3>
				</div>
				<p className="text-sm text-muted">{description}</p>
			</div>

			{action}
		</div>
	);
}

/**
 * A part of the profile that loads on its own: `fallback` while its data loads and `errorComponent` when it could not
 * be loaded, which is logged as failing to fetch `what`. The rest of the page stays as it is.
 */
export function SectionBoundary({ children, errorComponent, fallback, resetKey, what }: SectionBoundaryProps) {
	return (
		<CatchBoundary
			errorComponent={errorComponent}
			getResetKey={() => resetKey}
			onCatch={(error) => console.error(`Failed to fetch ${what}`, error)}
		>
			<Suspense fallback={fallback}>{children}</Suspense>
		</CatchBoundary>
	);
}

export function SectionError({ description, title }: { readonly description: string; readonly title: string }) {
	return (
		<Alert status="danger">
			<Alert.Indicator />
			<Alert.Content>
				<Alert.Title>{title}</Alert.Title>
				<Alert.Description>{description}</Alert.Description>
			</Alert.Content>
		</Alert>
	);
}

/** In place of a section that picks from the servers the user administers, when they could not be loaded. */
export function AdminGuildsError({ retryTo }: { readonly retryTo: string }) {
	return <SectionError description={`Refresh the page to ${retryTo}.`} title="Your servers could not be loaded" />;
}

interface SectionHeaderProps {
	readonly action?: ReactNode;
	readonly description: ReactNode;
	readonly icon: ComponentType<SVGProps<SVGSVGElement>>;
	readonly title: string;
}

interface SectionBoundaryProps {
	readonly children: ReactNode;
	readonly errorComponent: () => ReactNode;
	readonly fallback: ReactNode;
	readonly resetKey: string;
	/** What is loaded, as the log names it: "the user's API keys". */
	readonly what: string;
}
