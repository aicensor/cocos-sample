
export class ItemDefine {
    public ID: number = null as unknown as number;
    public Name: string = null as unknown as string;
    public Description: string = null as unknown as string;
    public Spot: number = null as unknown as number;
    public Type: number = null as unknown as number;
    public Category: string = null as unknown as string;
    public Level: number = null as unknown as number;
    public CanUse: boolean = null as unknown as boolean;
    public UseCD: number = null as unknown as number;
    public Price: number = null as unknown as number;
    public SellPrice: number = null as unknown as number;
    public StackLimit: number = null as unknown as number;
    public Icon: string = null as unknown as string;//没边框
    public Icon1: string = null as unknown as string;//正方形边框
    public Icon2: string = null as unknown as string;//圆形边框
    public Icon3: string = null as unknown as string;//BUFF图标
    public Score: number = null;
    public Buff: Array<number>;
}