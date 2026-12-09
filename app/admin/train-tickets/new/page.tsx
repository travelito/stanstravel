import { AdminBackLink } from "@/components/admin/AdminBackLink";
import { createTrainTicket } from "@/app/admin/train-tickets/actions";
import { TrainTicketForm } from "@/components/admin/TrainTicketForm";

export default function NewTrainTicketPage({ searchParams }: { searchParams: { error?: string } }) {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 py-10 sm:px-8 sm:py-12">
      <AdminBackLink href="/admin/train-tickets" label="Все жд-билеты" />
      <h1 className="font-display text-2xl mb-8">Новый жд-билет</h1>
      <TrainTicketForm action={createTrainTicket} error={searchParams.error} />
    </div>
  );
}
