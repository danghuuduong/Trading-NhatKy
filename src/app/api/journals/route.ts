import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { ObjectId } from "mongodb";

export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db();
    const { searchParams } = new URL(request.url);
    const hasPagination =
      searchParams.has("page") || searchParams.has("pageSize");

    const mapJournal = (item: any) => ({
      id: item._id.toString(),
      direction: item.direction,
      symbol: item.symbol ?? null,
      totalScore: item.totalScore,
      maxScore: item.maxScore,
      createdAt: item.createdAt,
      conditions: item.conditions,
      entry: item.entry,
      sl: item.sl,
      tp: item.tp,
      vol: item.vol,
      note: item.note,
      resultReason: item.resultReason ?? "",
      profit: item.profit,
      result: item.result,
      methodId: item.methodId ?? null,
      methodName: item.methodName ?? null,
    });

    if (hasPagination) {
      const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
      const pageSize = Math.min(
        200,
        Math.max(1, parseInt(searchParams.get("pageSize") || "10", 10) || 10)
      );
      const [total, journals] = await Promise.all([
        db.collection("journals").countDocuments({}),
        db
          .collection("journals")
          .find({})
          .sort({ timestamp: -1 })
          .skip((page - 1) * pageSize)
          .limit(pageSize)
          .toArray(),
      ]);

      return NextResponse.json({
        items: journals.map(mapJournal),
        total,
        page,
        pageSize,
      });
    }

    const journals = await db.collection("journals").find({}).sort({ timestamp: -1 }).toArray();
    return NextResponse.json(journals.map(mapJournal));
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.direction) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db();

    const timestamp = body.timestamp ? new Date(body.timestamp) : new Date();
    const createdAt =
      body.createdAt ||
      timestamp.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });

    const doc = {
      direction: body.direction,
      symbol: body.symbol ?? null,
      totalScore: body.totalScore ?? 0,
      maxScore: body.maxScore ?? 100,
      createdAt,
      conditions: body.conditions || [],
      entry: body.entry ?? null,
      sl: body.sl ?? null,
      tp: body.tp ?? null,
      vol: body.vol ?? null,
      note: body.note ?? "",
      resultReason: body.resultReason ?? "",
      profit: null,
      result: null,
      methodId: body.methodId ?? null,
      methodName: body.methodName ?? null,
      timestamp,
    };

    const result = await db.collection("journals").insertOne(doc);

    return NextResponse.json({
      id: result.insertedId.toString(),
      ...doc,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing journal id" }, { status: 400 });
    }

    const body = await request.json();
    const client = await clientPromise;
    const db = client.db();

    const updateFields: Record<string, any> = {};
    if (body.direction !== undefined) updateFields.direction = body.direction;
    if (body.symbol !== undefined) updateFields.symbol = body.symbol;
    if (body.totalScore !== undefined) updateFields.totalScore = body.totalScore;
    if (body.maxScore !== undefined) updateFields.maxScore = body.maxScore;
    if (body.conditions !== undefined) updateFields.conditions = body.conditions;
    if (body.entry !== undefined) updateFields.entry = body.entry;
    if (body.sl !== undefined) updateFields.sl = body.sl;
    if (body.tp !== undefined) updateFields.tp = body.tp;
    if (body.vol !== undefined) updateFields.vol = body.vol;
    if (body.note !== undefined) updateFields.note = body.note;
    if (body.resultReason !== undefined) updateFields.resultReason = body.resultReason;
    if (body.profit !== undefined) updateFields.profit = body.profit;
    if (body.result !== undefined) updateFields.result = body.result;
    if (body.methodId !== undefined) updateFields.methodId = body.methodId;
    if (body.methodName !== undefined) updateFields.methodName = body.methodName;
    if (body.createdAt !== undefined) updateFields.createdAt = body.createdAt;
    if (body.timestamp !== undefined) updateFields.timestamp = new Date(body.timestamp);

    const result = await db.collection("journals").updateOne(
      { _id: new ObjectId(id) },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Journal not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing journal id" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db();

    const result = await db.collection("journals").deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Journal not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

