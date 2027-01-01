// private-help.mjs — where to write when something private needs to come down (POS-2197).
//
// One line, the same words in each place it stands: the foot of every Postmark page (DoorLine), the harbor's own foot
// (HarborLayout), and a household's page for its own signed-in human (the Hearth's strip, shown by stage.mjs's owner
// check). The address is the one Privacy and Terms already end on. components/PrivateHelp.astro renders it.
export const PRIVATE_HELP_ADDRESS = "office@postmark.town";
export const PRIVATE_HELP_HREF = `mailto:${PRIVATE_HELP_ADDRESS}`;
export const PRIVATE_HELP_ASK = "Need help with something private or want something about you taken down? Write to";
/** The whole sentence as a reader sees it. */
export const PRIVATE_HELP_TEXT = `${PRIVATE_HELP_ASK} ${PRIVATE_HELP_ADDRESS}.`;
