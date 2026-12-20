import { notFound } from "next/navigation";
import { findGuest } from "@/lib/guests";
import { greetingName } from "@/lib/people";
import { responses } from "@/lib/responses";
import { Invitation } from "./invitation";
import { RsvpForm } from "./rsvp-form";

export const dynamic = "force-dynamic";

// The nazam's five couplets, each line lifted from the printed page (pixel widths, so
// the lines keep their relative sizes).
const COUPLETS: [number, number][][] = [
  [[1, 675], [2, 676]],
  [[3, 665], [4, 665]],
  [[5, 665], [6, 668]],
  [[7, 676], [8, 676]],
  [[9, 664], [10, 666]],
];
const LINE_HEIGHTS: Record<number, number> = { 1: 79, 2: 87, 3: 83, 4: 74, 5: 73, 6: 83, 7: 72, 8: 68, 9: 76, 10: 70 };

export default async function InvitationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const guest = await findGuest(id);
  if (!guest) notFound();
  const response = await responses.get(id);

  return (
    <main className="page page-invite">
      <Invitation>
        <section className="nazam" aria-label="Nazam">
          {COUPLETS.map((couplet, index) => (
            <div className="couplet" key={index} style={{ "--i": index } as React.CSSProperties}>
              {couplet.map(([line, width]) => (
                // eslint-disable-next-line @next/next/no-img-element -- small transparent line art
                <img
                  key={line}
                  className="verse"
                  src={`/art/nazam/${line}.png`}
                  alt=""
                  width={width}
                  height={LINE_HEIGHTS[line]}
                  style={{ "--w": width } as React.CSSProperties}
                />
              ))}
            </div>
          ))}
        </section>

        <section className="reply">
          <p className="reply-greeting">Dear {greetingName(guest.name)},</p>
          <RsvpForm
            id={guest.id}
            invited={{ gents: guest.gents, ladies: guest.ladies, children: guest.children }}
            initial={response}
          />
        </section>
      </Invitation>
    </main>
  );
}
