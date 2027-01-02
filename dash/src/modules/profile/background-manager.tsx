import { Alert, Button, toast } from "@heroui/react";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { type ChangeEvent, lazy, Suspense, useReducer, useRef } from "react";
import { flushSync } from "react-dom";
import ArrowUpFromLine from "~icons/gravity-ui/arrow-up-from-line";
import TrashBin from "~icons/gravity-ui/trash-bin";
import { FileDropzone } from "@/components/file-dropzone.tsx";
import type { UserBackground } from "@/modules/profile/api-types.ts";
import {
	backgroundKnownFromUser,
	deleteUserBackground,
	uploadUserBackground,
	userBackgroundQueryOptions,
} from "@/modules/profile/api.ts";
import {
	BackgroundHeader,
	BackgroundManagerSkeleton,
	BackgroundPreviewSkeleton,
} from "@/modules/profile/background-manager-skeleton.tsx";
import { backgroundReducer, initialBackgroundState } from "@/modules/profile/background-state.ts";
import { InlineError } from "@/modules/profile/inline-error.tsx";
import { BACKGROUND_MAX_FILE_SIZE_MB, BACKGROUND_TYPES } from "@/modules/profile/limits.ts";
import { SectionError } from "@/modules/profile/section.tsx";
import type { User } from "@/modules/session/api-types.ts";
import { extractErrorMessage } from "@/utils/extract-error-message.ts";

const CropBackgroundDialog = lazy(async () =>
	import("@/modules/profile/crop-background-dialog.tsx").then((mod) => ({ default: mod.CropBackgroundDialog })),
);
const DeleteBackgroundDialog = lazy(async () =>
	import("@/modules/profile/delete-background-dialog.tsx").then((mod) => ({ default: mod.DeleteBackgroundDialog })),
);

const UPLOAD_HINT = `${new Intl.ListFormat("en", { type: "disjunction" }).format(Object.values(BACKGROUND_TYPES))}. Max ${BACKGROUND_MAX_FILE_SIZE_MB} MB.`;

export function BackgroundManager({ user }: { readonly user: User }) {
	const known = backgroundKnownFromUser(user);

	return known ? (
		<Background background={known} />
	) : (
		<Suspense fallback={<BackgroundManagerSkeleton hasBackground={user.hasBackground} />}>
			<LoadedBackground />
		</Suspense>
	);
}

function LoadedBackground() {
	const { data: background } = useSuspenseQuery(userBackgroundQueryOptions());

	return <Background background={background} />;
}

function Background({ background }: { readonly background: UserBackground }) {
	if (background.status === "blacklisted") {
		return <BackgroundBlacklistNotice until={background.until} />;
	}

	return <BackgroundEditor background={background} />;
}

function BackgroundBlacklistNotice({ until }: { readonly until: string }) {
	return (
		<>
			<BackgroundHeader />

			<Alert status="warning">
				<Alert.Indicator />
				<Alert.Content>
					<Alert.Title>Custom backgrounds are disabled for your account</Alert.Title>
					<Alert.Description>
						Your access to custom rank card backgrounds was revoked due to past offenses. It will be restored on{" "}
						<time dateTime={until} suppressHydrationWarning>
							{new Date(until).toLocaleDateString(undefined, {
								day: "numeric",
								month: "long",
								year: "numeric",
							})}
						</time>
						.
					</Alert.Description>
				</Alert.Content>
			</Alert>
		</>
	);
}

function BackgroundUnreadable() {
	const { isFetching, refetch } = useQuery(userBackgroundQueryOptions());

	return (
		<>
			<SectionError description="Try again to see or change it." title="Your background could not be loaded" />
			<Button isPending={isFetching} onPress={() => void refetch()} size="sm" variant="danger">
				Try again
			</Button>
		</>
	);
}

/** Stays mounted when a refetch cannot read the background, so that a file being cropped or uploaded is not lost. */
function BackgroundEditor({ background }: BackgroundEditorProps) {
	const queryClient = useQueryClient();
	// Holds both requests' progress: the mutations only carry them and report how they settled
	const [state, dispatch] = useReducer(backgroundReducer, initialBackgroundState);
	const isRefreshing = state.status === "refreshing";
	const shown = isRefreshing ? state : background;
	const fileInputRef = useRef<HTMLInputElement>(null);

	const upload = useMutation({
		mutationFn: async (cropped: Promise<File>) => uploadUserBackground(await cropped),
		// Offline the request fails, instead of waiting for the connection in a dialog that can't be closed
		networkMode: "always",
		onError: () => dispatch({ type: "uploadFailed" }),
		onSuccess: async () => {
			// Flushed, so the page is no longer inert in the next frame, when the closed dialog gives the focus back to it
			flushSync(() => dispatch({ type: "uploaded" }));
			await queryClient.invalidateQueries({ queryKey: userBackgroundQueryOptions().queryKey });
			dispatch({ type: "refreshed" });
		},
	});

	const remove = useMutation({
		mutationFn: deleteUserBackground,
		// Offline the request fails, instead of waiting for the connection in a dialog that can't be closed
		networkMode: "always",
		onError: (error) => {
			toast.danger(extractErrorMessage(error, "Failed to delete background."));
			dispatch({ type: "deleteFailed" });
		},
		onSuccess: () => {
			queryClient.setQueryData(userBackgroundQueryOptions().queryKey, { status: "none" });
			dispatch({ type: "deleted" });
		},
	});

	function handleFileInput(event: ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];
		if (file) dispatch({ file, type: "filePicked" });
		// Cleared, so picking the same file again after its dialog closed is still a change
		event.target.value = "";
	}

	function handleFileDrop(file: File | null) {
		if (file) dispatch({ file, type: "filePicked" });
	}

	return (
		<>
			<BackgroundHeader
				action={
					background.status === "set" && (
						<div className="flex gap-2">
							<Button
								className="font-medium"
								isPending={isRefreshing}
								onPress={() => fileInputRef.current?.click()}
								size="sm"
								variant="secondary"
							>
								<ArrowUpFromLine className="size-4" />
								Replace
							</Button>
							<Button
								aria-label="Delete background"
								isIconOnly
								isPending={isRefreshing}
								onPress={() => dispatch({ type: "deleteRequested" })}
								size="sm"
								variant="danger"
							>
								<TrashBin className="size-4" />
							</Button>
						</div>
					)
				}
			/>

			<input
				accept={Object.keys(BACKGROUND_TYPES).join(",")}
				className="hidden"
				onChange={handleFileInput}
				ref={fileInputRef}
				type="file"
			/>

			{isRefreshing && <BackgroundPreviewSkeleton />}

			{shown.status === "set" && (
				<div className="overflow-hidden rounded-2xl border border-border">
					<img
						alt="Your rank card background"
						className="aspect-4/1 w-full object-cover"
						height={240}
						src={shown.url}
						width={960}
					/>
				</div>
			)}

			{shown.status === "none" && (
				<FileDropzone
					className="aspect-4/2 sm:aspect-4/1"
					onFileDrop={handleFileDrop}
					onPress={() => fileInputRef.current?.click()}
				>
					<span className="flex flex-col items-center gap-2 text-muted">
						<ArrowUpFromLine className="size-8" />
						<span className="text-sm">Drag & drop or click to upload</span>
						<span className="text-xs">{UPLOAD_HINT}</span>
					</span>
				</FileDropzone>
			)}

			{shown.status === "unreadable" && <BackgroundUnreadable />}

			<InlineError error={state.status === "idle" ? state.error : null} />

			<Suspense>
				{(state.status === "cropping" || state.status === "uploading") && (
					<CropBackgroundDialog
						error={state.status === "cropping" ? state.error : null}
						file={state.file}
						isUploading={state.status === "uploading"}
						onClose={() => dispatch({ type: "dismissed" })}
						onConfirm={(cropped) => {
							dispatch({ type: "uploadStarted" });
							upload.mutate(cropped);
						}}
					/>
				)}

				{(state.status === "confirmingDelete" || state.status === "deleting") && (
					<DeleteBackgroundDialog
						isDeleting={state.status === "deleting"}
						onClose={() => dispatch({ type: "dismissed" })}
						onConfirm={() => {
							dispatch({ type: "deleteStarted" });
							remove.mutate();
						}}
					/>
				)}
			</Suspense>
		</>
	);
}

interface BackgroundEditorProps {
	readonly background: Exclude<UserBackground, { status: "blacklisted" }>;
}
