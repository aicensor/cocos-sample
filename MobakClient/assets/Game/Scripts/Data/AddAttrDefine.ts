import proto from "../../Proto/proto.js";

export class AddAttrDefine{
    public ID:number=null as unknown as number;
	public Range:Array<number>=null as unknown as Array<number>;
    public Probability:number=null as unknown as number;
    public Type:proto.Message.AddAttrType=null as unknown as proto.Message.AddAttrType;
}