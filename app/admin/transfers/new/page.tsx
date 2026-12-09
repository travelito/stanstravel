import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { createTransfer } from "@/app/admin/transfers/actions";
import { TransferForm } from "@/components/admin/TransferForm";

export default function NewTransferPage({ searchParams }: { searchParams: { error?: string } }) {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 py-10 sm:px-8 sm:py-12">
      <AdminBackLink href="/admin/transfers" label="Все трансферы" />
      <h1 className="font-display text-2xl mb-8">Новый трансфер</h1>
      <TransferForm action={createTransfer} error={searchParams.error} />
    </div>
  );
}
