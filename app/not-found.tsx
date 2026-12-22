import { SearchBox, Shell } from "@/components/Shell";
import { PALETTES } from "@/lib/palettes";

export default function NotFound() {
  return (
    <Shell palette={PALETTES[3]}>
      <section className="lost">
        <h1 className="fat">The needle skipped.</h1>
        <p>There is no page at this address. Look up a username instead.</p>
        <SearchBox />
      </section>
    </Shell>
  );
}
