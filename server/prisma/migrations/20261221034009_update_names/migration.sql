/*
  Warnings:

  - You are about to drop the column `pointEarned` on the `Order` table. All the data in the column will be lost.
  - Added the required column `pointsEarned` to the `Order` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Order" DROP COLUMN "pointEarned",
ADD COLUMN     "pointsEarned" INTEGER NOT NULL;
