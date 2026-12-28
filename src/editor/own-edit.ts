import { Annotation } from "@codemirror/state";

/** Marks the changes made by the plugin, which already take care of the comments. */
export const ownEdit = Annotation.define<true>();
