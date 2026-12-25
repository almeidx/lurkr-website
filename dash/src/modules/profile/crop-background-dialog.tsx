import "react-image-crop/dist/ReactCrop.css";
import { Button, Modal } from "@heroui/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { centerCrop, type Crop, makeAspectCrop, type PercentCrop, ReactCrop } from "react-image-crop";
import { BACKGROUND_ASPECT_RATIO } from "@/modules/profile/limits.ts";

/**
 * The narrowest the crop can be dragged, in on-screen pixels. Without it, a handle dragged onto the opposite corner
 * leaves an empty crop: `keepSelection` stops a new one from being drawn, and an empty crop cannot be uploaded.
 */
const MIN_CROP_WIDTH = 64;

export function CropBackgroundDialog({ error, file, isUploading, onClose, onConfirm }: CropBackgroundDialogProps) {
	const [crop, setCrop] = useState<Crop>();
	// In percent of the image: the first one is measured on screen while the dialog's opening animation still scales it
	const [completedCrop, setCompletedCrop] = useState<PercentCrop>();
	const [imageSrc, setImageSrc] = useState<string>();
	const imgRef = useRef<HTMLImageElement>(null);

	useEffect(() => {
		const url = URL.createObjectURL(file);
		// oxlint-disable-next-line react/set-state-in-effect -- the object URL has to be created where it is revoked: one made during render is revoked by StrictMode's effect re-run while still in use
		setImageSrc(url);

		return () => URL.revokeObjectURL(url);
	}, [file]);

	const onImageLoad = useCallback((event: React.SyntheticEvent<HTMLImageElement>) => {
		const { width, height } = event.currentTarget;
		setCrop(
			centerCrop(makeAspectCrop({ unit: "%", width: 100 }, BACKGROUND_ASPECT_RATIO, width, height), width, height),
		);
	}, []);

	function handleConfirm() {
		if (!imgRef.current || !completedCrop) return;

		onConfirm(
			getCroppedBlob(imgRef.current, completedCrop, file.type).then(
				(blob) => new File([blob], file.name, { type: file.type }),
			),
		);
	}

	return (
		<Modal.Backdrop
			isDismissable={!isUploading}
			isKeyboardDismissDisabled={isUploading}
			isOpen
			onOpenChange={(open) => !open && onClose()}
		>
			<Modal.Container placement="center">
				<Modal.Dialog className="sm:max-w-2xl">
					<Modal.CloseTrigger isDisabled={isUploading} />
					<Modal.Header>
						<Modal.Heading>Crop Background</Modal.Heading>
						<p className="text-sm text-muted">
							{`Drag to reposition the crop area. The image will be cropped to a ${BACKGROUND_ASPECT_RATIO}:1 aspect ratio.`}
						</p>
					</Modal.Header>
					<Modal.Body className="overflow-hidden">
						{imageSrc && (
							<ReactCrop
								aspect={BACKGROUND_ASPECT_RATIO}
								className="max-w-full [&_img]:max-w-full"
								crop={crop}
								keepSelection
								minWidth={MIN_CROP_WIDTH}
								onChange={(c) => setCrop(c)}
								onComplete={(_, percentCrop) => setCompletedCrop(percentCrop)}
							>
								<img alt="Crop preview" className="max-h-[60vh]" onLoad={onImageLoad} ref={imgRef} src={imageSrc} />
							</ReactCrop>
						)}
						{error && <p className="mt-2 text-sm text-danger-soft-foreground">{error}</p>}
					</Modal.Body>
					<Modal.Footer>
						<Button isDisabled={isUploading} onPress={onClose} variant="secondary">
							Cancel
						</Button>
						<Button isDisabled={!completedCrop} isPending={isUploading} onPress={handleConfirm} variant="primary">
							{isUploading ? "Uploading..." : "Crop & Upload"}
						</Button>
					</Modal.Footer>
				</Modal.Dialog>
			</Modal.Container>
		</Modal.Backdrop>
	);
}

async function getCroppedBlob(image: HTMLImageElement, crop: PercentCrop, mimeType: string): Promise<Blob> {
	const scaleX = image.naturalWidth / 100;
	const scaleY = image.naturalHeight / 100;
	// The edges are rounded, not the size: a rounded position and a rounded size can add up to a pixel outside the image
	const left = Math.round(crop.x * scaleX);
	const top = Math.round(crop.y * scaleY);

	const canvas = document.createElement("canvas");
	canvas.width = Math.round((crop.x + crop.width) * scaleX) - left;
	canvas.height = Math.round((crop.y + crop.height) * scaleY) - top;

	const ctx = canvas.getContext("2d")!;
	ctx.drawImage(image, left, top, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);

	return new Promise((resolve, reject) => {
		canvas.toBlob(
			(blob) => {
				if (blob) resolve(blob);
				else reject(new Error("Failed to create cropped image."));
			},
			mimeType,
			0.92,
		);
	});
}

interface CropBackgroundDialogProps {
	/** Why the last upload of `file` failed. */
	readonly error: string | null;
	readonly file: File;
	/** The upload belongs to the section: while it runs, the dialog cannot be dismissed. */
	readonly isUploading: boolean;
	readonly onClose: () => void;
	/** `cropped` rejects when the crop could not be drawn, which fails the upload it starts. */
	readonly onConfirm: (cropped: Promise<File>) => void;
}
