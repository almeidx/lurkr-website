import { DecoratorNode, type NodeKey, type SerializedLexicalNode } from "lexical";
import type { ReactNode } from "react";
import { type MessageToken, tokenCode } from "@/utils/message-tokens.ts";
import { MessageTokenView } from "./MessageTokenView.tsx";

/* oxlint-disable class-methods-use-this -- the methods a Lexical node overrides */

// oxlint-disable-next-line react/prefer-function-component -- a Lexical node, not a component
export class MessageTokenNode extends DecoratorNode<ReactNode> {
	public readonly __token: MessageToken;

	public constructor(token: MessageToken, key?: NodeKey) {
		super(key);
		this.__token = token;
	}

	public static override getType() {
		return "message-token";
	}

	public static override clone(node: MessageTokenNode) {
		return new MessageTokenNode(node.__token, node.__key);
	}

	public static override importJSON(serialized: SerializedMessageTokenNode) {
		return new MessageTokenNode(serialized.token).updateFromJSON(serialized);
	}

	public override exportJSON(): SerializedMessageTokenNode {
		return { ...super.exportJSON(), token: this.__token };
	}

	public override createDOM() {
		return document.createElement("span");
	}

	public override updateDOM() {
		return false;
	}

	public override getTextContent() {
		return tokenCode(this.__token);
	}

	// The caret steps over a token in one key press, instead of selecting it first
	public override isKeyboardSelectable() {
		return false;
	}

	public override decorate() {
		return <MessageTokenView token={this.__token} />;
	}
}

type SerializedMessageTokenNode = SerializedLexicalNode & { token: MessageToken };
