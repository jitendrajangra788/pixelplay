import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AddressForm } from "@/components/site/address-form";
import { SurfaceCard } from "@/components/site/chrome";
import { deleteAddress, setDefaultAddress } from "@/lib/actions/account";
import { getAccount } from "@/lib/account";
import { prisma } from "@/lib/db";
import { storeGhostClass } from "@/lib/styles";

export const metadata: Metadata = { title: "Saved addresses", robots: { index: false, follow: false } };

export default async function AddressesPage() {
  const account = await getAccount();
  if (!account) redirect("/account/login?next=/account/addresses");

  const addresses = await prisma.userAddress.findMany({
    where: { userId: account.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });

  return (
    <div>
      <h2 className="text-2xl font-bold tracking-tight text-[#f3eee4]">Saved addresses</h2>
      <p className="mt-2 text-sm leading-6 text-[#9a9080]">
        Your default address auto-fills checkout. Add home, office, or family addresses once — no retyping.
      </p>

      {addresses.length ? (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {addresses.map((address) => (
            <li key={address.id}>
              <SurfaceCard className="h-full p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-[#f3eee4]">{address.label || "Address"}</p>
                  {address.isDefault ? (
                    <span className="rounded-full bg-[#c9a227]/15 px-2.5 py-1 text-[11px] font-semibold text-[#e8d48a] ring-1 ring-[#c9a227]/30">
                      Default at checkout
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 text-sm leading-6 text-[#9a9080]">
                  {address.name}
                  <br />
                  {address.address1}
                  {address.address2 ? `, ${address.address2}` : ""}
                  <br />
                  {address.city}, {address.region} {address.postalCode}
                  <br />
                  {address.country}
                  {address.phone ? ` · ${address.phone}` : ""}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {!address.isDefault ? (
                    <form action={setDefaultAddress}>
                      <input type="hidden" name="id" value={address.id} />
                      <button type="submit" className={storeGhostClass}>
                        Use at checkout
                      </button>
                    </form>
                  ) : null}
                  <form action={deleteAddress}>
                    <input type="hidden" name="id" value={address.id} />
                    <button
                      type="submit"
                      className="inline-flex min-h-10 items-center rounded-full border border-rose-500/30 px-4 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/10"
                    >
                      Remove
                    </button>
                  </form>
                </div>
              </SurfaceCard>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 rounded-2xl border border-dashed border-[#d4af37]/30 bg-[#14110e] px-5 py-8 text-center text-sm text-[#9a9080]">
          No saved addresses yet. Add one below and checkout will fill it automatically.
        </p>
      )}

      <h3 className="mt-10 text-lg font-semibold text-[#f3eee4]">Add a new address</h3>
      <div className="mt-4">
        <AddressForm />
      </div>
    </div>
  );
}
