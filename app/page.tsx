import Link from "next/link";
import { Sleeve, Vinyl } from "@/components/Art";
import { SearchBox, Shell } from "@/components/Shell";
import { Recent } from "@/components/Recent";
import { PALETTES } from "@/lib/palettes";
import { WALL } from "@/lib/wall";

export default function Home() {
  return (
    <Shell>
      <section className="hero">
        <Vinyl name="shadcn" palette={PALETTES[2]} speed={0.35} />
        <h1 className="fat">Your GitHub has a beat.</h1>
        <div className="say">
          <p>Seven days, seven instruments. Every week you code is a step. Type a username and press play.</p>
          <SearchBox />
          <Recent />
        </div>
      </section>
      <nav className="wall" aria-label="Records to try">
        {WALL.map((n) => (
          <Link key={n} href={`/pulse/${n}`} prefetch={false}>
            <Sleeve name={n} />
            <span>{n}</span>
          </Link>
        ))}
      </nav>
      <section className="doors">
        <Link href="/compare" className="band c">
          <div>
            <h2 className="fat title">Clash</h2>
            <p>Put two developers on two decks, ride the crossfader, and settle it over seven rounds.</p>
          </div>
          <div className="duo"><Sleeve name="tj" /><Sleeve name="shadcn" /></div>
        </Link>
        <Link href="/crate" className="band b">
          <div>
            <h2 className="fat title">Crate</h2>
            <p>Flip through the newest repos people are starring, like records in a shop.</p>
          </div>
          <div className="fan"><Sleeve name="gaearon" /><Sleeve name="kentcdodds" /><Sleeve name="mitchellh" /></div>
        </Link>
      </section>
    </Shell>
  );
}
