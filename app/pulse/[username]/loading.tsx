import Navbar from "@/components/layout/Navbar";
import LoadingSequence from "@/components/shared/LoadingSequence";

export default function Loading() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <LoadingSequence />
      </main>
    </div>
  );
}