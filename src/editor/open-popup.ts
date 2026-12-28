/** What the editor needs to know about the popup on screen, if there is one. */
export interface OpenPopup {
	/** Comments it can show. None while a new one is being written. */
	ids: string[];
	isOpen: boolean;
	position: () => void;
	/** Called when the text of the note has changed. */
	refresh: () => void;
	destroy: () => void;
}

export const NO_POPUP: OpenPopup = {
	ids: [],
	isOpen: false,
	position: () => {},
	refresh: () => {},
	destroy: () => {},
};

export interface PopupHost {
	/** Closes the popup and gives focus back to the note. */
	close: () => void;
	/** Closes the popup and leaves focus where it is. */
	dismiss: () => void;
}
