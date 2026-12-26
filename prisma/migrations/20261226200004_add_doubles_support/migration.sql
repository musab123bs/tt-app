-- AlterEnum
ALTER TYPE "MatchType" ADD VALUE 'DOUBLES';

-- AlterTable
ALTER TABLE "Match" ADD COLUMN     "player3Id" TEXT,
ADD COLUMN     "player4Id" TEXT;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_player3Id_fkey" FOREIGN KEY ("player3Id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_player4Id_fkey" FOREIGN KEY ("player4Id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
