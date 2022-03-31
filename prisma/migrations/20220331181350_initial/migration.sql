-- CreateEnum
CREATE TYPE "MediaType" AS ENUM ('FILE', 'IMAGE', 'PDF');

-- CreateTable
CREATE TABLE "Media" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "type" "MediaType" NOT NULL DEFAULT E'FILE',
    "url" TEXT NOT NULL,

    CONSTRAINT "Media_pkey" PRIMARY KEY ("id")
);
