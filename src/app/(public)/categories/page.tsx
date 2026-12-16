import { permanentRedirect } from "next/navigation";

/** Categories browse lives in Shop — same pattern as big stores (one catalog + filters). */
export default function CategoriesRedirectPage() {
  permanentRedirect("/puzzles");
}
