import "@/modules/dashboard/messages/preview/message-preview.css";
import { Alert, Button } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { isHTTPError } from "ky";
import { type PropsWithChildren, use, useId, useState } from "react";
import logoSmallImg from "@/assets/logo-small.webp";
import { Input } from "@/components/form/input.tsx";
import { Label } from "@/components/form/label.tsx";
import { useDebouncedValue } from "@/lib/use-debounced-value.ts";
import type { Guild } from "@/modules/dashboard/api-types.ts";
import { MESSAGE_FORMATS } from "@/modules/dashboard/messages/message-format.ts";
import type { TemplateRenderRequest } from "@/modules/dashboard/messages/preview/api-types.ts";
import { templateRenderQueryOptions } from "@/modules/dashboard/messages/preview/api.ts";
import { EmbedPreview } from "@/modules/dashboard/messages/preview/embed-preview.tsx";
import {
	markdownReady,
	MessageMarkup,
	MessagePreviewContext,
} from "@/modules/dashboard/messages/preview/message-markup.tsx";
import { messagePreviewState } from "@/modules/dashboard/messages/preview/message-preview-state.ts";
import { PreviewSpinner } from "@/modules/dashboard/messages/preview/preview-spinner.tsx";
import type { PreviewTemplate } from "@/modules/dashboard/messages/preview/preview-template.ts";
import { SessionUser } from "@/modules/session/session-user.tsx";
import type { Channel, Role } from "@/utils/discord.ts";
import type { Snowflake } from "@/utils/snowflake.ts";

const SAMPLE_DELAY = 300;

// What the bot posts for the templates in the form's `values`, saved or not, with the control of the example value
// they are rendered for
export function TemplatePreview<Values>({ guild, template, values }: TemplatePreviewProps<Values>) {
	const sampleId = useId();
	const fallback = template.defaultSample(values);
	const max = template.maxSample;
	const [typed, setTyped] = useState(String(fallback));
	// The whole of it, as the number input reads it: `1e3` is 1000
	const number = Number(typed);
	// The example value typed, once it has stayed the same for a moment: `fallback` while it is not one
	const sample = useDebouncedValue(
		Number.isSafeInteger(number) && number >= 1 && number <= (max ?? Number.MAX_SAFE_INTEGER) ? number : fallback,
		SAMPLE_DELAY,
	);

	return (
		<MessagePreview
			channels={guild.channels}
			guildId={guild.id}
			issues={template.issues?.(values)}
			request={template.request(values, sample)}
			roles={guild.roles}
		>
			<div className="flex items-center gap-2">
				<Label htmlFor={sampleId}>{template.sampleLabel}</Label>

				<Input
					className="w-24 min-w-0"
					id={sampleId}
					max={max}
					min={1}
					onChange={setTyped}
					placeholder="1"
					type="number"
					value={typed}
				/>
			</div>
		</MessagePreview>
	);
}

// What the bot posts for `request`, as the API renders it, with the control of its example value as children. The API is
// not asked about templates the form has `issues` with: it would refuse them.
function MessagePreview({ channels, children, guildId, issues, request, roles }: MessagePreviewProps) {
	const hasMarkdown = use(markdownReady);
	const query = useQuery({
		...templateRenderQueryOptions(guildId, request),
		// The route is rate limited: a request that failed is asked again by "Try again" only, not by opening the dialog,
		// coming back to its example value or to the window, or reconnecting
		enabled: ({ state }) => !issues?.length && state.status !== "error",
	});
	// Kept here: the query has no message while it loads another request's, or once that has failed
	const [lastMessage, setLastMessage] = useState(query.data ?? null);

	if (query.data && query.data !== lastMessage) {
		setLastMessage(query.data);
	}

	const preview = messagePreviewState({ issues, lastMessage, query });

	if (preview.status === "issues") {
		return (
			<Alert role="alert" status="warning">
				<Alert.Indicator />
				<Alert.Content>
					<Alert.Title>Fix these to see the preview</Alert.Title>
					<Alert.Description>
						<ul>
							{preview.issues.map((issue) => (
								<li className="first-letter:uppercase" key={issue}>
									{issue}
								</li>
							))}
						</ul>
					</Alert.Description>
				</Alert.Content>
			</Alert>
		);
	}

	if (preview.status === "loading") {
		return <PreviewSpinner />;
	}

	const { message, status } = preview;
	const isRetrying = status === "refresh-failed" && preview.isRetrying;
	// Discord trims the content of a message
	const content = message?.content?.trim();
	const embed = message?.embed;

	return (
		<div className="flex flex-col gap-4">
			{children}

			{hasMarkdown ? null : (
				<p className="text-sm text-warning" role="alert">
					Discord's formatting could not be loaded: the text is shown as it is written.
				</p>
			)}

			{status === "failed" || status === "refresh-failed" ? (
				<Alert role="alert" status="danger">
					<Alert.Indicator />
					<Alert.Content>
						<Alert.Title>The preview could not be loaded</Alert.Title>
						<Alert.Description>{failureMessage(preview.error)}</Alert.Description>
						<Button
							className="mt-2"
							isPending={isRetrying}
							onPress={() => void query.refetch()}
							size="sm"
							variant="danger"
						>
							Try again
						</Button>
					</Alert.Content>
				</Alert>
			) : null}

			{message ? (
				<div
					aria-busy={status === "refreshing" || status === "replacing" || isRetrying}
					className={clsx(
						"message-preview @container rounded-2xl border border-border bg-(--discord-background) p-3 text-(--discord-text) transition-opacity sm:p-4",
						(status === "replacing" || status === "failed") && "opacity-60",
					)}
				>
					{content || embed ? (
						// Narrow, the avatar is small and beside the name, so that the message has the whole width
						<div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 @sm:items-start @sm:gap-x-4">
							<img
								alt="Lurkr's avatar"
								className="size-6 rounded-full @sm:row-span-2 @sm:size-10"
								height={40}
								src={logoSmallImg}
								width={40}
							/>

							<div className="flex items-center gap-1.5 leading-[1.375rem]">
								<span className="font-medium text-(--discord-strong)">Lurkr</span>
								<span className="rounded-sm bg-blurple px-1 text-[0.625rem] leading-[0.9375rem] font-semibold text-white">
									APP
								</span>
							</div>

							<div className="col-span-2 @sm:col-span-1 @sm:col-start-2">
								<SessionUser>
									{(session) => (
										<MessagePreviewContext
											value={{ channels, roles, user: session.status === "signedIn" ? session.user : null }}
										>
											{content ? (
												<div className="leading-[1.375rem] [overflow-wrap:anywhere] whitespace-pre-wrap">
													<MessageMarkup format={MESSAGE_FORMATS.content} jumbo text={content} />
												</div>
											) : null}

											{embed ? <EmbedPreview embed={embed} /> : null}
										</MessagePreviewContext>
									)}
								</SessionUser>
							</div>
						</div>
					) : (
						<p className="text-sm text-(--discord-muted)">
							Nothing is posted: there is no message{request.kind === "xp" ? " or embed" : ""} for these example values.
						</p>
					)}
				</div>
			) : null}
		</div>
	);
}

// Why the API did not render, for the alert: whatever it is, the page and its unsaved edits stay. The rate limit bans
// with a 403 whose message is "Forbidden", where the guild's own is "Missing access".
function failureMessage(error: Error) {
	if (!isHTTPError<{ message?: string } | null>(error)) {
		return error.message;
	}

	const { status } = error.response;
	const isBan = status === 403 && typeof error.data === "object" && error.data?.message === "Forbidden";

	if (status === 429 || isBan) return "Too many previews. Try again in a minute.";
	if (status === 401 || status === 403 || status === 404) {
		return "You are signed out, or can no longer manage this server.";
	}
	if (status === 400) return "Lurkr would not save these values: saving shows what to fix.";

	return error.message;
}

interface TemplatePreviewProps<Values> {
	readonly guild: Guild;
	readonly template: PreviewTemplate<Values>;
	readonly values: Values;
}

interface MessagePreviewProps extends PropsWithChildren {
	readonly channels: readonly Channel[];
	readonly guildId: Snowflake;
	// What the form's schema says of the templates, when it would not save them
	readonly issues?: readonly string[];
	readonly request: TemplateRenderRequest;
	readonly roles: readonly Role[];
}
