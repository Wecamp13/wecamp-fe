import type { ColumnDef } from "@tanstack/react-table";
import dayjs from "dayjs";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { UserData } from "./page";
import { useTranslations } from "next-intl";
import { tableFeaturesConfig } from "@/components/table/config/table-features";
import TableHeaderColumn from "@/components/table/TableHeaderColumn";
import TableHeaderLeftColumn from "@/components/table/TableHeaderLeftColumn";

function ActionsCell({ user }: { user: UserData }) {
  const t = useTranslations("index");
  console.log(user);

  return (
    <div className="flex items-center justify-center space-x-1 md:space-x-2">
      <Button className="cursor-pointer" variant="editBtn">
        {t("update")}
      </Button>

      <Button className="cursor-pointer" variant="deleteBtn">
        {t("delete")}
      </Button>
    </div>
  );
}

export const columns: ColumnDef<typeof tableFeaturesConfig, UserData>[] = [
  {
    id: "select",

    header: ({ table }) => (
      <Checkbox
        checked={table.getIsAllPageRowsSelected()}
        indeterminate={
          table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected()
        }
        onCheckedChange={(value) => {
          table.toggleAllPageRowsSelected(!!value);
        }}
        aria-label="Select all"
      />
    ),

    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => {
          row.toggleSelected(!!value);
        }}
        aria-label="Select row"
      />
    ),
  },

  {
    accessorKey: "id",
    header: () => <TableHeaderLeftColumn text="id" />,
  },

  {
    accessorKey: "name",
    header: () => <TableHeaderLeftColumn text="name" />,
  },

  {
    accessorKey: "email",
    header: () => <TableHeaderLeftColumn text="email" />,
  },

  {
    accessorKey: "created_at",

    header: () => <TableHeaderLeftColumn text="created_at" />,

    cell: ({ row }) => (
      <div>{dayjs(row.original.created_at).format("DD-MM-YYYY HH:mm:ss")}</div>
    ),
  },

  {
    id: "actions",

    header: () => <TableHeaderColumn text="action" />,

    cell: ({ row }) => (
      <div className="m-2 flex w-full justify-center">
        <ActionsCell user={row.original} />
      </div>
    ),
  },
];
