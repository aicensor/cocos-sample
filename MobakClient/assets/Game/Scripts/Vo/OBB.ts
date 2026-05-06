import { Vec2 } from "cc";
import { Util } from "../Utils/Util";

export class OBB{
    public centerPoint:Vec2;
    public extents:Array<number>;
    public axes:Array<Vec2>;
    public _width:number;
    public _height:number;
    public _rotation:number;

    private axes0 = new Vec2();
    private axes1 = new Vec2();

    public setData(centerPoint:Vec2, width:number, height:number, rotation:number) {
        this.centerPoint = centerPoint;
        this.extents = [width / 2, height / 2];
        this.axes = [this.axes0.set(Util.toFixed(Math.cos(rotation), 2), Util.toFixed(Math.sin(rotation), 2)), this.axes1.set(Util.toFixed(-1 * Math.sin(rotation), 2), Util.toFixed(Math.cos(rotation), 2))];

        this._width = width;
        this._height = height;
        this._rotation = rotation;
    }


     public getProjectionRadius(axis) {
            return this.extents[0] * Math.abs(axis.dot(this.axes[0])) + this.extents[1] * Math.abs(axis.dot(this.axes[1]));
        }
}