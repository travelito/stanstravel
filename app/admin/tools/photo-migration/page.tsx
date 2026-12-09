import { getPhotoMigrationInventory, getPhotoMigrationStats } from "@/app/admin/tools/photo-migration/actions";
import { PhotoMigrationClient } from "@/components/admin/PhotoMigrationClient";

export const dynamic = "force-dynamic";

export default async function PhotoMigrationPage() {
  const [inventory, stats] = await Promise.all([getPhotoMigrationInventory(), getPhotoMigrationStats()]);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-6 py-12">
      <div>
        <p className="font-mono text-xs uppercase tracking-wide text-ink/50">Администрирование / производительность</p>
        <h1 className="mt-2 font-display text-2xl">Оптимизация существующих фотографий</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-ink/70">
          Инструмент создаёт новые варианты WebP из текущих полноразмерных изображений: миниатюра до 20 KB, карточка до 60 KB и крупное изображение до 100 KB. Ссылки записи переключаются только после успешной загрузки всех вариантов.
        </p>
      </div>

      <PhotoMigrationClient
        records={inventory.records}
        enabled={inventory.enabled}
        skippedRecords={inventory.skippedRecords}
        legacyImageRows={inventory.legacyImageRows}
        alreadyMigratedRecords={inventory.alreadyMigratedRecords}
        stats={stats}
      />

      <div className="border-t border-ink/10 pt-4 text-xs leading-5 text-ink/50">
        Старые файлы намеренно сохраняются. Удаление старых и неиспользуемых объектов — отдельная операция после проверки всех страниц и резервной копии.
      </div>
    </div>
  );
}
