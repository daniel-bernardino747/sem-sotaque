CREATE TABLE "rodadas" (
	"conta_id" uuid PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rodadas_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "rodadas" ADD CONSTRAINT "rodadas_conta_id_contas_id_fk" FOREIGN KEY ("conta_id") REFERENCES "public"."contas"("id") ON DELETE cascade ON UPDATE no action;