import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";

export async function GET(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db();
    const { searchParams } = new URL(request.url);
    const hasPagination =
      searchParams.has("page") || searchParams.has("pageSize");

    const mapTask = (item: any) => ({
      id: item._id.toString(),
      title: item.title,
      dueTime: item.dueTime,
      priority: item.priority || "LOW",
      status: item.status || "PENDING",
      note: item.note || "",
      order: typeof item.order === "number" ? item.order : undefined,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    });

    if (hasPagination) {
      const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
      const pageSize = Math.min(
        200,
        Math.max(1, parseInt(searchParams.get("pageSize") || "10", 10) || 10)
      );
      const [total, tasks] = await Promise.all([
        db.collection("urgent_tasks").countDocuments({}),
        db
          .collection("urgent_tasks")
          .find({})
          .sort({ order: 1, createdAt: -1, _id: -1 })
          .skip((page - 1) * pageSize)
          .limit(pageSize)
          .toArray(),
      ]);

      return NextResponse.json({
        items: tasks.map(mapTask),
        total,
        page,
        pageSize,
      });
    }

    const tasks = await db
      .collection("urgent_tasks")
      .find({})
      .sort({ order: 1, createdAt: -1, _id: -1 })
      .toArray();

    return NextResponse.json(tasks.map(mapTask));
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.title) {
      return NextResponse.json({ error: "Tiêu đề công việc là bắt buộc" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db();

    // Nếu danh sách đã từng sắp xếp (có order), gán order nhỏ nhất - 1 để việc mới luôn lên đầu
    const minOrderDoc = await db
      .collection("urgent_tasks")
      .find({ order: { $type: "number" } })
      .sort({ order: 1 })
      .limit(1)
      .toArray();

    const newTask: Record<string, any> = {
      title: body.title.trim(),
      dueTime: body.dueTime || new Date().toISOString(),
      priority: body.priority || "LOW",
      status: body.status || "PENDING",
      note: body.note ? body.note.trim() : "",
      ...(minOrderDoc.length > 0 ? { order: minOrderDoc[0].order - 1 } : {}),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("urgent_tasks").insertOne(newTask);

    return NextResponse.json({
      id: result.insertedId.toString(),
      ...newTask,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const queryId = searchParams.get("id");
    const body = await request.json();

    const client = await clientPromise;
    const db = client.db();

    // Cập nhật hàng loạt thứ tự vị trí
    if (Array.isArray(body.orders)) {
      const ops = body.orders
        .filter((item: any) => item && item.id && typeof item.order === "number")
        .map((item: any) => ({
          updateOne: {
            filter: { _id: new ObjectId(item.id) },
            update: { $set: { order: item.order, updatedAt: new Date() } },
          },
        }));

      if (ops.length > 0) {
        await db.collection("urgent_tasks").bulkWrite(ops);
      }

      return NextResponse.json({ success: true });
    }

    const id = queryId || body.id;

    if (!id) {
      return NextResponse.json({ error: "Thiếu ID công việc" }, { status: 400 });
    }

    const updateFields: any = {
      updatedAt: new Date(),
    };
    if (body.title !== undefined) updateFields.title = body.title.trim();
    if (body.dueTime !== undefined) updateFields.dueTime = body.dueTime;
    if (body.priority !== undefined) updateFields.priority = body.priority;
    if (body.status !== undefined) updateFields.status = body.status;
    if (body.note !== undefined) updateFields.note = body.note ? body.note.trim() : "";

    await db.collection("urgent_tasks").updateOne(
      { _id: new ObjectId(id) },
      { $set: updateFields }
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const client = await clientPromise;
    const db = client.db();

    const { searchParams } = new URL(request.url);
    const queryId = searchParams.get("id");
    const queryIds = searchParams.get("ids");

    // Case 1: Single id from query param
    if (queryId) {
      await db.collection("urgent_tasks").deleteOne({ _id: new ObjectId(queryId) });
      return NextResponse.json({ success: true, count: 1 });
    }

    // Case 2: Comma-separated ids in query param
    if (queryIds) {
      const idsArray = queryIds.split(",").map((id) => new ObjectId(id.trim()));
      const res = await db.collection("urgent_tasks").deleteMany({ _id: { $in: idsArray } });
      return NextResponse.json({ success: true, count: res.deletedCount });
    }

    // Case 3: Body JSON with ids array
    try {
      const body = await request.json();
      if (body.ids && Array.isArray(body.ids) && body.ids.length > 0) {
        const idsArray = body.ids.map((id: string) => new ObjectId(id));
        const res = await db.collection("urgent_tasks").deleteMany({ _id: { $in: idsArray } });
        return NextResponse.json({ success: true, count: res.deletedCount });
      }
    } catch {
      // Body might be empty
    }

    return NextResponse.json({ error: "Không tìm thấy id cần xóa" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
