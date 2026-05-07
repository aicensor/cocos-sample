import { Vec2, Rect, Quat, Vec3, clamp01 } from "cc";
import { NetConfig } from "../Network/NetConfig";
import { DataManager } from "../Managers/DataManager";
import { OBB } from "../Vo/OBB";
import { LogicRenderConvert } from "../UI/Battle/Utils/LogicRenderConvert";

export class MathUtil{
	    //
        // 摘要:
        //     Radians-to-degrees conversion constant (Read Only).
        public static readonly Rad2Deg:number = 57.29578;
    
   /**数组根据数组对象中的某个属性值进行排序的方法 
     * 使用例子：newArray.sort(sortBy('number',false)) //表示根据number属性降序排列;若第二个参数不传递，默认表示升序排序
     * @param attr 排序的属性 如number属性
     * @param rev true表示升序排列，false降序排序
     * */
    public static sortBy(attr:any, rev:any){
        //第二个参数没有传递 默认升序排列
        if(rev ==  undefined){
            rev = 1;
        }else{
            rev = (rev) ? 1 : -1;
        }
        
        return function(a:any, b:any){
            a = a[attr];
            b = b[attr];
            if(a < b){
                return rev * -1;
            }
            if(a > b){
                return rev * 1;
            }
            return 0;
        }
    }

    /**
     * 获取角度
     * @param x 
     * @param y 
     */
    public static GetAngle(x:number, y:number):number {
        let hd = Math.atan2(y, x);
        let angle = hd * 180 / (Math.PI);
        return angle;
    }

    /**
     * 计算两点之间的距离
     * @param startX 
     * @param startY 
     * @param endX 
     * @param endY 
     */
    public static GetDistance(startX:number, startY:number, endX:number, endY:number):number {
        // let xLen=Math.abs(endX-startX);
        // let yLen=Math.abs(endY-startY);
        // // //console.log('startX:'+startX+'====startY:'+startY+'====endX:'+endX+'====endY:'+ endY+'===xLen:'+xLen+'===='+yLen+'===='+((xLen*xLen)+(yLen*yLen)))
        // return Math.sqrt(xLen*xLen+yLen*yLen);
		return Math.hypot(endX - startX, endY - startY);
    }


       /**
      * 算出旋转后方向向量
      */
     public static rotateVec3(q: Quat, v: Vec3, dest: Vec3 | null = null): Vec3 {
        if (dest === null) dest = new Vec3();
    
        const qx = q.x,
    
          qy = q.y,
    
          qz = q.z,
    
          qw = q.w;
    
        const x = v.x,
    
          y = v.y,
    
          z = v.z;
    
        const ix = x * qw + qy * z - qz * y,
    
          iy = y * qw + qz * x - qx * z,
    
          iz = z * qw + qx * y - qy * x,
    
          iw = -qx * x - qy * y - qz * z;
    
        dest.x = ix * qw + iw * -qx + iy * -qz - iz * -qy;
    
        dest.y = iy * qw + iw * -qy + iz * -qx - ix * -qz;
    
        dest.z = iz * qw + iw * -qz + ix * -qy - iy * -qx;
    
        return dest;
    
      }

      /**
       * 判断点是否在矩形区域中
       * @param point
       * @param rect 
       */
      public static vec2InRect(point:Vec2,rect:Rect):boolean{
         return rect.contains(point);
      }
     
      /**
       * 插值
       * @param fromVec3 
       * @param toVec3  
       * @param dt  update执行时间间隔
       * @param se  完成时间
	   * @param getVec3Flag  返回Vec3的变量类型 1:from Vec3  2:to Vec3  3:创建一个Vec3
       */
      public static lerp(fromVec3:Vec3, toVec3:Vec3, dt:number, se:number, getVec3Flag:number = 1):Vec3{
          let xv = this.lerpV(fromVec3.x, toVec3.x, dt, se);
          let yv = this.lerpV(fromVec3.y, toVec3.y, dt, se);
          let zv = this.lerpV(fromVec3.z, toVec3.z, dt, se);
		//   //console.log('xv='+xv+'，yv='+yv+'，zv='+zv+'，se='+se+'，dt='+dt)
		if(getVec3Flag == 1){
		  fromVec3.set(fromVec3.x+xv, fromVec3.y+yv, fromVec3.z+zv);
          return fromVec3;
		}else if(getVec3Flag == 2){
		  toVec3.set(toVec3.x+xv, toVec3.y+yv, toVec3.z+zv);
		  return toVec3;
		}else{
		  return new Vec3(xv, yv, zv);
		}
      }

      /**
       * 计算插值距离
       * @param fromV 
       * @param toV 
       * @param dt 
       * @param se 
       */
      private static lerpV(fromV:number, toV:number, dt:number, se:number){
        if(fromV == toV){
          return 0;
        }
        let zf = -1;
        if(toV > fromV){  //计算正负系数
            zf = 1;
        }
        let syJl=Math.abs(toV - fromV);  //剩余距离
        let jl = syJl/se*dt;  //移动的距离
        if(syJl < jl){
          jl = syJl;
        }
        let v = zf * jl;
        return v;
      }
      
      /**
       * 秒转逻辑帧
       * @param second 秒
       */
      public static secondToFrame(second:number):number{
          return Math.floor(second * 1000 / NetConfig.frameTime);
	  }
	  
      /**
       * 逻辑帧转秒
       * @param frame 逻辑帧
       */
     public static frameToSecond(frame:number):number{
		return Math.ceil(frame * NetConfig.frameTime / 1000);
	}

	 /**
       * 逻辑帧转秒(保留小数)
       * @param frame 逻辑帧
       */
	  public static frameToSecond2(frame:number):number{
		return frame * NetConfig.frameTime / 1000;
	}

	/**
       * 逻辑帧转毫秒
       * @param frame 逻辑帧数
       */
	public static frameToMillisecond(frame:number):number{
		return Math.floor(frame * NetConfig.frameTime);
	}

	/**
       * 毫秒转逻辑帧
       * @param frame 逻辑帧数
       */
	  public static millisecondToFrame(millisecond:number):number{
		return Math.floor(millisecond / NetConfig.frameTime);
	}


  /// <summary>
	/// 长度平方
	/// </summary>
	public static sqrMagnitude(t:Vec3, obj:Vec3):number{
		let dx = Math.abs(t.x - obj.x);
		let dy = Math.abs(t.z - obj.z);
		return dx * dx + dy * dy;
  } 

  /// <summary>
	/// 长度平方
	/// </summary>
	public static sqrMagnitude2(pointX:number, pointY:number, circleX:number, circleY:number):number{
		let dx = Math.abs(circleX - pointX);
		let dy = Math.abs(circleY - pointY);
		return dx * dx + dy * dy;
  } 
  
  private static vec2SubtractTemp = new Vec3();
  /**
   * 两个向量相减
   * @param a 
   * @param b 
   */
  public static vec2Subtract(a:Vec3, b:Vec3, out?:Vec3){
	this.vec2SubtractTemp.set(a.x - b.x , 0, a.z - b.z);
	if(out){
		out.set(this.vec2SubtractTemp.x, this.vec2SubtractTemp.y, this.vec2SubtractTemp.z);
		return out;
	}
	return  this.vec2SubtractTemp;
  } 

  /**
   * 数字范围限制(不小于0，不大于range)
   * @param num 数字
   * @param range 范围
   */
  public static NumberRange(num:number, range:number):number{
	if (num < 0) {
		num = num + range;
	} else if (num > range) {
		num = num - range;
	}
	return num;
  }

  /// <summary>
	/// 返回0~359的角度值
	/// </summary>
	public static Angle(a:Vec3):number{
    let hd = Math.atan2(a.z, a.x);
    let angle = hd * 180 / (Math.PI);
    if(angle < 0){
      angle=angle+360;
    }else if(angle > 360){
      angle=angle-360;
    }
		return Math.floor(angle);
	}

    //点和圆碰撞
	public static CollidePointAndCircle(_p:Vec3, _c:Vec3, _radius:number): boolean{
		let sprRadius = _radius * _radius;
		let sqrDistance = MathUtil.sqrMagnitude(_c, _p);
		return sqrDistance < sprRadius;
  }
   //点和圆碰撞
	public static CollidePointAndCircle2(pointX:number, pointY:number, circleX:number, circleY:number, _radius:number): boolean{
		let sprRadius = _radius * _radius;
		let sqrDistance = MathUtil.sqrMagnitude2(pointX, pointY, circleX, circleY);
		return sqrDistance < sprRadius;
  }
  
  /// <summary>
	/// 
	///	点和圆的碰撞,圆不动修正点的位置
	/// </summary>
	/// <returns><c>true</c>, if point and circle was collided, <c>false</c> otherwise.</returns>
	/// <param name="_p">碰撞点.</param>
	/// <param name="_c">碰撞圆心.</param>
	/// <param name="_radius">圆半径.</param>
	/// <param name="_amend">修正值.</param>
	/// 
	public static CollidePointAndCircleRevise(_p:Vec3,_c:Vec3,  _radius:number, _amend:Vec3):boolean{
		_amend.set(0, 0, 0);
		//Debug.Log("障碍的半径是 " + _amend);
		let sprRadius = _radius * _radius;

		let sqrDistance = MathUtil.sqrMagnitude(_c, _p); // -c.x --p.x平方  =  -c.z --p.z

		if (sqrDistance >= sprRadius) { // 没有碰撞
			// //console.log('没有碰撞sqrDistance='+sqrDistance+'，sprRadius='+sprRadius)
			return false;
		}
		// //console.log('碰撞了')

		// 使用整数平方根近似，确保跨平台确定性
		let distance = Math.round(Math.sqrt(sqrDistance));
		if (distance < 1) distance = 1; // 避免除零
		let penetration = _radius - distance; // 穿透深度
		if (penetration < 1) penetration = 1; // 最小推出1单位防止卡边
		// 使用角度查表获取方向(rockerSpeeds值域为-100~100，需除以100归一化)
		let _angle = MathUtil.Angle(MathUtil.vec2Subtract(_p , _c));
		let rockerSpeedVo = DataManager.Instance.rockerSpeeds[_angle];
		let ax = Math.round(penetration * rockerSpeedVo.x / 100);
		let az = Math.round(penetration * rockerSpeedVo.y / 100);
		// 保证至少推出1单位
		if (ax === 0 && az === 0) {
			ax = rockerSpeedVo.x > 0 ? 1 : (rockerSpeedVo.x < 0 ? -1 : 0);
			az = rockerSpeedVo.y > 0 ? 1 : (rockerSpeedVo.y < 0 ? -1 : 0);
		}
		_amend.set(ax, 0, az);
		return true;
  }

  /// <summary>
	/// 圆和圆的碰撞,圆2不动,修正是的是圆1的位置
	/// </summary>
	/// <returns><c>true</c>, if circle and circle was collided, <c>false</c> otherwise.</returns>
	/// <param name="_c1">圆1的圆心.</param>
	/// <param name="_c2">圆2的圆心.</param>
	/// <param name="_radius1">圆1的半径.</param>
	/// <param name="_radius2">圆2的半径.</param>
	/// <param name="_amend">修正值.</param>
	public static CollideCircleAndCircleRevise(_c1:Vec3,_c2:Vec3,_radius1:number,_radius2:number,  _amend:Vec3):boolean{
		return MathUtil.CollidePointAndCircleRevise(_c1,_c2,(_radius1 + _radius2), _amend);  //  // 角色位置，  障碍位置， 角色半径，障碍半径。
	}
	/// <summary>
	/// 圆和圆的碰撞,2个圆的位置都修正
	/// </summary>
	/// <returns><c>true</c>, if circle and circle was collided, <c>false</c> otherwise.</returns>
	/// <param name="_c1">圆1的圆心.</param>
	/// <param name="_c2">圆2的圆心.</param>
	/// <param name="_radius1">圆1的半径.</param>
	/// <param name="_radius2">圆2的半径.</param>
	/// <param name="_amend1">圆1的修正值.</param>
	/// <param name="_amend2">圆2的修正值.</param>
	public static CollideCircleAndCircleRevise2(_c1:Vec3, _c2:Vec3, _radius1:number, _radius2:number, _amend1:Vec3, _amend2:Vec3):boolean{
		_amend1.set(0, 0, 0);
		_amend2.set(0, 0, 0);

		let radiusSum = _radius1 + _radius2;
		let sprRadius = radiusSum * radiusSum;

		let sqrDistance = MathUtil.sqrMagnitude(_c1, _c2);

		if (sqrDistance >= sprRadius) {
			return false;
		}

		let distance =  Math.floor(Math.sqrt(sqrDistance));
		let _angle = MathUtil.Angle(MathUtil.vec2Subtract(_c1 , _c2));
    let amendDis = 1 + Math.floor((radiusSum - distance) * 0.5)/100;
    
    let rockerSpeedVo = DataManager.Instance.rockerSpeeds[_angle];
    _amend1.set(amendDis * rockerSpeedVo.x, 0, amendDis * rockerSpeedVo.y);
    _amend2.set(-1 * _amend1.x, 0, -1 * _amend1.z);
		return true;
	}
  
	/**
	 * 根据角度获取弧度
	 * @param angle 
	 */
  public static getRadianByAngle(angle:number):number
	{
		return (Math.PI * angle / 180.0);
	}

	private static collideCircleAndRectRotateReviseTempVec3 = new Vec3();

	/**
	 * 矩形角点 MTV：在角点圆形重叠区时沿最近的轴推出（保留切向滑动）
	 * signX: 角点在矩形哪一侧（+1=右, -1=左）；signZ: +1=上, -1=下
	 * 返回 false 表示实际未与角点圆形相交（局部坐标系下）
	 */
	private static resolveRectCornerMTV(_c1:Vec3, cornerX:number, cornerZ:number, _radius:number, _amend:Vec3, signX:number, signZ:number):boolean {
		let dxOff = (_c1.x - cornerX) * signX;
		let dzOff = (_c1.z - cornerZ) * signZ;
		let R2 = _radius * _radius;
		let D2 = dxOff * dxOff + dzOff * dzOff;
		if (D2 >= R2) {
			_amend.set(0, 0, 0);
			return false;
		}
		// 几何脱离距离（不加额外 +1 epsilon），与侧边分支的 (rrx - _c1.x) 保持一致，
		// 避免相邻矩形接缝处把玩家额外弹出 1 单位。仅在四舍五入塌缩为 0 时兜底为 1。
		let dxClear = Math.round(Math.sqrt(R2 - dzOff * dzOff)) - dxOff;
		let dzClear = Math.round(Math.sqrt(R2 - dxOff * dxOff)) - dzOff;
		if (dxClear < 1) dxClear = 1;
		if (dzClear < 1) dzClear = 1;
		if (dxClear <= dzClear) {
			_amend.set(dxClear * signX, 0, 0);
		} else {
			_amend.set(0, 0, dzClear * signZ);
		}
		return true;
	}

  /**
   * 圆形和旋转矩形碰撞， 带修正
   * @param _c1    圆坐标
   * @param _radius1 圆半径
   * @param _rCenter  矩形坐标
   * @param _half_w  矩形宽
   * @param _half_h  矩形高
   * @param  _amend 效正偏移
   * @param  _dir  旋转矩形角度
   */
	public static CollideCircleAndRectRotateRevise(_c1:Vec3, _radius1:number, _rCenter:Vec3, _half_w:number,  _half_h:number, _amend:Vec3,  _dir:number):boolean {
		//实际宽高除2，才能和算法对应起来
		_half_w = _half_w / 2;
		_half_h = _half_h / 2;
		
	_amend.set(0, 0, 0);
		//Debug.Log("_dir   "  + _dir);
		_dir = Math.round(_dir) % 360; // 确保整数角度，跨平台确定性
		let radian = this.getRadianByAngle(_dir);
		let X = _rCenter.x * Math.cos(radian) + _rCenter.z * Math.sin(radian);

		let Z = -_rCenter.x * Math.sin(radian) + _rCenter.z * Math.cos(radian);

		//Debug.Log("x " + X);
		//Debug.Log("z " + Z);
		_rCenter.x = Math.round(X);
		_rCenter.z = Math.round(Z);
		X = _c1.x * Math.cos(radian) + _c1.z * Math.sin(radian);

		Z = -_c1.x * Math.sin(radian) + _c1.z * Math.cos(radian);

		_c1.x = Math.round(X);
		_c1.z = Math.round(Z);

		/*
			*l:左
			*r:右
			*t:上/顶
			*b:下/底
		*/
		let llx = _rCenter.x - _half_w - _radius1;
		if (_c1.x <= llx)
		{
			return false;
		}

		let bby = _rCenter.z - _half_h - _radius1;
		if (_c1.z <= bby)
		{
			return false;
		}

		let rrx = _rCenter.x + _half_w + _radius1;
		if (_c1.x >= rrx)
		{
			return false;
		}

		let tty = _rCenter.z + _half_h + _radius1;
		if (_c1.z >= tty)
		{
			return false;
		}

		let lx = _rCenter.x - _half_w;
		let by = _rCenter.z - _half_h;
		let rx = _rCenter.x + _half_w;
		let ty = _rCenter.z + _half_h;

		if (_c1.x <= lx)
		{
			if (_c1.z > ty)
			{
				//左上角顶点圆区: 沿最近轴推出，避免径向推回滑动方向
				if (!MathUtil.resolveRectCornerMTV(_c1, lx, ty, _radius1, _amend, -1, 1)) return false;
			}
			else if (_c1.z < by)
			{
				//左下角顶点圆区
				if (!MathUtil.resolveRectCornerMTV(_c1, lx, by, _radius1, _amend, -1, -1)) return false;
			}
			else
			{
				//左侧矩形: 推到左边界外
				_amend.set(llx - _c1.x, 0, 0);
			}
		}
		else if (_c1.x >= rx)
		{
			if (_c1.z > ty)
			{
				//右上角顶点圆区
				if (!MathUtil.resolveRectCornerMTV(_c1, rx, ty, _radius1, _amend, 1, 1)) return false;
			}
			else if (_c1.z < by)
			{
				//右下角顶点圆区
				if (!MathUtil.resolveRectCornerMTV(_c1, rx, by, _radius1, _amend, 1, -1)) return false;
			}
			else
			{
				//右侧矩形: 推到右边界外
				_amend.set(rrx - _c1.x, 0, 0);
			}
		}
		else
		{
			if (_c1.z > ty)
			{
				//中上矩形
				_amend.set(0, 0, tty - _c1.z);
			}
			else if (_c1.z < by)
			{
				//中下矩形
				_amend.set(0, 0, bby - _c1.z);
			}
			else
			{
				//矩形内 - 推向最近的边
				let distToLeft = _c1.x - llx;
				let distToRight = rrx - _c1.x;
				let distToBottom = _c1.z - bby;
				let distToTop = tty - _c1.z;
				let minDist = Math.min(distToLeft, distToRight, distToBottom, distToTop);

				if (minDist === distToLeft)
				{
					_amend.set(-distToLeft, 0, 0);
				}
				else if (minDist === distToRight)
				{
					_amend.set(distToRight, 0, 0);
				}
				else if (minDist === distToBottom)
				{
					_amend.set(0, 0, -distToBottom);
				}
				else
				{
					_amend.set(0, 0, distToTop);
				}
			}
		}
		if (_amend.x != 0 || _amend.z != 0)
		{
			 let radian2 = this.getRadianByAngle(-_dir);
			  X = _amend.x * Math.cos(radian2) + _amend.z * Math.sin(radian2);

			  Z = -_amend.x * Math.sin(radian2) +_amend.z * Math.cos(radian2);

			// 使用Math.round避免截断，并保证最小推出量为1防止卡边
			_amend.x = Math.round(X);
			_amend.z = Math.round(Z);
			if (_amend.x === 0 && _amend.z === 0) {
				_amend.x = X > 0 ? 1 : (X < 0 ? -1 : 0);
				_amend.z = Z > 0 ? 1 : (Z < 0 ? -1 : 0);
			}

		}
		// _amend.x = -_amend.x;
		// _amend.z = -_amend.z;
		return true;
	}


	private static OBB1 = new OBB();
	private static OBB2 = new OBB();
	private static OBB1Vec2 = new Vec2();
	private static OBB2Vec2 = new Vec2();
	  /**
       * 判断矩形和矩形碰撞检测
       * @param rect
       * @param rect2
       */
	  public static rectInRect(OBB1x:number, OBB1y:number, OBB1w:number, OBB1h:number, OBB1r:number,
		                       OBB2x:number, OBB2y:number, OBB2w:number, OBB2h:number, OBB2r:number):boolean{
		this.OBB1.setData(this.OBB1Vec2.set(OBB1x, OBB1y), OBB1w, OBB1h, OBB1r * Math.PI / 180);
		this.OBB2.setData(this.OBB2Vec2.set(OBB2x, OBB2y), OBB2w, OBB2h, OBB2r * Math.PI / 180);
		return this.detectorOBBvsOBB(this.OBB1, this.OBB2);
	 }

	 private static detectorOBBvsOBB(OBB1:OBB, OBB2:OBB) { 
		var nv = OBB1.centerPoint.subtract(OBB2.centerPoint);
		var axisA1 = OBB1.axes[0];
		if (OBB1.getProjectionRadius(axisA1) + OBB2.getProjectionRadius(axisA1) <= Math.abs(nv.dot(axisA1))) return false;
		var axisA2 = OBB1.axes[1];
		if (OBB1.getProjectionRadius(axisA2) + OBB2.getProjectionRadius(axisA2) <= Math.abs(nv.dot(axisA2))) return false;
		var axisB1 = OBB2.axes[0];
		if (OBB1.getProjectionRadius(axisB1) + OBB2.getProjectionRadius(axisB1) <= Math.abs(nv.dot(axisB1))) return false;
		var axisB2 = OBB2.axes[1];
		if (OBB1.getProjectionRadius(axisB2) + OBB2.getProjectionRadius(axisB2) <= Math.abs(nv.dot(axisB2))) return false;
		return true;
	}

	/// <summary>
	/// 圆和正圆弧的碰撞,带位置修正
	/// </summary>
	/// <returns><c>true</c>, if circle and arc was collided, <c>false</c> otherwise.</returns>
	/// <param name="_c1">圆心.</param>
	/// <param name="_radius1">圆半径.</param>
	/// <param name="_arcCen">圆弧圆心.</param>
	/// <param name="_arcRadius">圆弧所在圆半径.</param>
	/// <param name="_arcAngle">角度.</param>
	/// <param name="_arcAngleSize">角度范围.</param>
	/// <param name="_amend">修正值.</param>
	public static CollideCircleAndArcRevise(_c1:Vec3, _radius1:number, _arcCen:Vec3, _arcRadius:number, _arcAngle:number, _arcAngleSize:number, _amend:Vec3):boolean{
		_amend.set(0, 0, 0);
		let radiusSum = _radius1 + _arcRadius;
		let sqrRadiusSum = radiusSum * radiusSum;
		let sqrDistance = this.sqrMagnitude(_c1, _arcCen);
		if (sqrDistance >= sqrRadiusSum) {
			return false;
		}
		let radiusDel = _radius1 - _arcRadius;
		let sqrRadiusDel = radiusDel * radiusDel;
		if (sqrDistance <= sqrRadiusDel) {
			return false;
		}
		let _angle = MathUtil.Angle(MathUtil.vec2Subtract(_c1 , _arcCen));
		let _point1Angle = _arcAngle + _arcAngleSize;
		let _point2Angle = _arcAngle - _arcAngleSize;
		let inArc;
		if (_point2Angle < 0) {
			let _angle1 = this.NumberRange(_angle - _point2Angle, 360);
			if (_angle1 >= 0 && _angle1 <= (_point1Angle - _point2Angle)) {
				inArc = true;
			} else {
				inArc = false;
			}
		} 
		else if(_point1Angle > 360){
			let _delA = _point1Angle - 360;
			let _angle1 = this.NumberRange(_angle - _delA, 360);
			if (_angle1 >= (_point2Angle - _delA) && _angle1 <= 360) {
				inArc = true;
			} else {
				inArc = false;
			}
		}
		else {
			if (_angle >= _point2Angle && _angle <= _point1Angle) {
				inArc = true;
			} else {
				inArc = false;
			}
		}
		if (inArc) {
			//在圆弧内,需要修正
			let _arcRadiusSqr = _arcRadius * _arcRadius;			
			let distance = Math.floor(Math.sqrt(sqrDistance));
			let amendDis;
			let amendAngle;
			if (sqrDistance >= _arcRadiusSqr) {
				//向外修正
				amendDis = 1 + Math.floor(radiusSum - distance) / 100;
				amendAngle = _angle;
			} else {
				amendDis = 1 + Math.floor(distance - Math.abs(radiusDel)) / 100;
				amendAngle = MathUtil.Angle(MathUtil.vec2Subtract(_arcCen , _c1));
			}

			let rockerSpeedVo = DataManager.Instance.rockerSpeeds[amendAngle];
			_amend.set(Math.floor(amendDis * rockerSpeedVo.x), 0, Math.floor(amendDis * rockerSpeedVo.y));			
			return true;
		}

		
		let _point1 =  this.AngleDirMove(_point1Angle, (_arcRadius/100), _arcCen);

		let _result1 = this.CollidePointAndCircleRevise (_c1, _point1, _radius1, _amend);
		if (_result1) {
			return _result1;	
		}
			

		let _point2 = this.AngleDirMove(_point2Angle, (_arcRadius/100), _arcCen);

		let _result2 = this.CollidePointAndCircleRevise (_c1, _point2, _radius1, _amend);
		if (_result2) {
			return _result2;	
		}
		return false;
	}

	private static angleSpeedRideTemp = new Vec3();
	/**
	 * 向一个方向移动距离
	 * @param angle 角度
	 * @param dis 距离
	 * @param currentPos 当前位置
	 */
	public static AngleDirMove(angle:number, dis:number, currentPos?:Vec3, out?:Vec3):Vec3{
		angle = Math.floor(this.NumberRange(angle, 360));
		let rockerSpeedVo = DataManager.Instance.rockerSpeeds[angle];
		this.angleSpeedRideTemp.set(dis * rockerSpeedVo.x + (currentPos ? currentPos.x : 0), 0 , dis * rockerSpeedVo.y + (currentPos ? currentPos.z : 0));
		if(out){
			out.set(this.angleSpeedRideTemp.x, this.angleSpeedRideTemp.y, this.angleSpeedRideTemp.z);
			return out;
		}
		return this.angleSpeedRideTemp;
	}


	/*
	 * 圆和正圆弧的碰撞,不带位置修正
	 */
	public static CollideCircleAndArc(_c1:Vec3, _radius1:number, _arcCen:Vec3, _arcRadius:number, _arcAngle:number, _arcAngleSize:number):boolean{
		let radiusSum = _radius1 + _arcRadius;
		let sqrRadiusSum = radiusSum * radiusSum;
		let sqrDistance = this.sqrMagnitude(_c1, _arcCen);
		if (sqrDistance >= sqrRadiusSum) {
			return false;
		}
		let radiusDel = _radius1 - _arcRadius;
		let sqrRadiusDel = radiusDel * radiusDel;
		if (sqrDistance <= sqrRadiusDel) {
			return false;
		}
		let _angle = MathUtil.Angle(MathUtil.vec2Subtract(_c1 , _arcCen));
		if (Math.abs(_angle - _arcAngle) <= _arcAngleSize) {
			return true;
		}
		let _point1Angle = Math.floor(this.NumberRange(_arcAngle + _arcAngleSize, 360));
		
		let _point1 =  this.AngleDirMove(_point1Angle, (_arcRadius/100), _arcCen);
		let _result1 = this.CollidePointAndCircle (_c1, _point1, _radius1);
		if (_result1) {
			return _result1;	
		}
		let _point2Angle = Math.floor(this.NumberRange(_arcAngle - _arcAngleSize, 360));

		let _point2 =  this.AngleDirMove(_point2Angle, (_arcRadius/100), _arcCen);
		let _result2 = this.CollidePointAndCircle (_c1, _point2, _radius1);
		if (_result2) {
			return _result2;	
		}
		return false;
	}

	
	private static _circleCenterTemp = new Vec3();
	private static _arcAreaCenterTemp = new Vec3();
	private static _point1Temp = new Vec3();
	private static _point2Temp = new Vec3();
	private static _line1PointTemp = new Vec3();
	private static _line2PointTemp = new Vec3();
	private static amendLine1PTemp = new Vec3();
	private static _circleVecTemp = new Vec3();
	private static _lineTemp = new Vec3();
	private static _crossTemp = new Vec3();
	private static vecProjTemp = new Vec3();
	private static proj_endTemp = new Vec3();
	private static angelVecTemp = new Vec3();
	private static amendLine2PTemp = new Vec3();
	private static _circleVec2Temp = new Vec3();
	private static _line2Temp = new Vec3();
	private static _cross2Temp = new Vec3();
	private static _outAmend1Temp = new Vec3();
	private static _outAmend2Temp = new Vec3();
	private static _outAmend3Temp = new Vec3();
	
	
	
	
	
	/// <summary>
	/// 圆和正圆扇面的碰撞,带位置修正
	/// </summary>
	/// <returns><c>true</c>, if circle and arc was collided, <c>false</c> otherwise.</returns>
	/// <param name="_c1">圆心.</param>
	/// <param name="_radius1">圆半径.</param>
	/// <param name="_arcCen">扇面圆心.</param>
	/// <param name="_arcRadius">扇面所在圆半径.</param>
	/// <param name="_arcAngle">角度.</param>
	/// <param name="_arcAngleSize">角度范围.</param>
	/// <param name="_amend">修正值.</param>
	public static CollideCircleAndArcAreaRevise(_c1:Vec3,  _radius1:number,  _arcCen:Vec3, _arcRadius:number, _arcAngle:number, _arcAngleSize:number, _amend:Vec3):boolean{
		_amend.set(0, 0, 0);
		let radiusSum = _radius1 + _arcRadius;
		let sqrRadiusSum = radiusSum * radiusSum;
		let sqrDistance = this.sqrMagnitude (_c1, _arcCen);  
		if (sqrDistance >= sqrRadiusSum) {
			return false;
		}
		let _angle = MathUtil.Angle(MathUtil.vec2Subtract(_c1 , _arcCen));
		let _point1Angle = _arcAngle + _arcAngleSize;
		let _point2Angle = _arcAngle - _arcAngleSize;
		let inArc;
		if (_point2Angle < 0) {
			let _angle1 = Math.floor(this.NumberRange(_angle - _point2Angle, 360));
			if (_angle1 >= 0 && _angle1 <= (_point1Angle - _point2Angle)) {
				inArc = true;
			} else {
				inArc = false;
			}
		} 
		else if(_point1Angle > 360){
			let _delA = _point1Angle - 360;
			let _angle1 = Math.floor(this.NumberRange(_angle - _delA, 360));
			if (_angle1 >= (_point2Angle - _delA) && _angle1 <= 360) {
				inArc = true;
			} else {
				inArc = false;
			}
		}
		else {
			if (_angle >= _point2Angle && _angle <= _point1Angle) {
				inArc = true;
			} else {
				inArc = false;
			}
		}
		if (inArc) {
			//在圆弧内,需要修正
			let distance = Math.floor(Math.sqrt(sqrDistance));
			let amendDis = 1 + Math.floor(radiusSum - distance) / 100;
			
			this.AngleDirMove(_angle, amendDis, undefined, _amend);
			return true;
		}
		//线段修正
		LogicRenderConvert.LogicToRender_TwoVec3_3f(this._circleCenterTemp, _c1.x, _c1.y, _c1.z);
		LogicRenderConvert.LogicToRender_TwoVec3_3f(this._arcAreaCenterTemp, _arcCen.x, _arcCen.y, _arcCen.z);

		
		this.AngleDirMove(_point1Angle, (_arcRadius/100), _arcCen, this._point1Temp);		
		this.AngleDirMove(_point2Angle, (_arcRadius/100), _arcCen, this._point2Temp);

		LogicRenderConvert.LogicToRender_TwoVec3_3f(this._line1PointTemp, this._point1Temp.x, this._point1Temp.y, this._point1Temp.z);
		LogicRenderConvert.LogicToRender_TwoVec3_3f(this._line2PointTemp, this._point2Temp.x, this._point2Temp.y, this._point2Temp.z);
		//线段1修正
		let amendline1 = false;
		this.amendLine1PTemp.set(0, 0, 0);
		this.vec2Subtract(this._circleCenterTemp , this._arcAreaCenterTemp, this._circleVecTemp);
		this.vec2Subtract(this._line1PointTemp , this._arcAreaCenterTemp, this._lineTemp);

	   Vec3.cross(this._crossTemp, this._circleVecTemp, this._lineTemp);
		if (this._crossTemp.z <= 0) {
			//在线段的左侧,即多边形的外侧
			Vec3.project(this.vecProjTemp, this._circleVecTemp, this._lineTemp);//投影点
			let disLine = this._lineTemp.length();
			let proj_begin = this.vecProjTemp.length();

			let proj_end = this.vec2Subtract(this.vecProjTemp , this._lineTemp, this.proj_endTemp).length();
			let projlengh = proj_begin + proj_end;
			if ((disLine + 1) >= projlengh) {
				//投影在线段上
				let dis = Math.floor(Math.sqrt(this._circleVecTemp.lengthSqr() - this.vecProjTemp.lengthSqr()));
				let disRadius = _radius1 / 100;
				if (dis < disRadius) {
					//需要修正
					amendline1 = true;
					let amendDis = 1 + Math.floor(_radius1 / 100 - dis);
					this.vec2Subtract(this._circleVecTemp , this.vecProjTemp, this.angelVecTemp);
					
					let angle1 = Math.atan2(this.angelVecTemp.y, this.angelVecTemp.x) * this.Rad2Deg;
					let amendAngle = Math.floor(this.NumberRange(angle1, 360));

					this.AngleDirMove(amendAngle, amendDis, undefined, this.amendLine1PTemp);
				}
			} else {
				//投影不在当前线段上
			}
		}
		//线段2修正
		let amendline2 = false;
		this.amendLine2PTemp.set(0, 0, 0);

		this.vec2Subtract(this._circleCenterTemp , this._line2PointTemp, this._circleVec2Temp);				
		this.vec2Subtract(this._arcAreaCenterTemp , this._line2PointTemp, this._line2Temp);

		Vec3.cross(this._cross2Temp, this._circleVec2Temp, this._line2Temp);
		if (this._cross2Temp.z <= 0) {
			//在线段的左侧,即多边形的外侧
			Vec3.project (this.vecProjTemp, this._circleVec2Temp, this._line2Temp);//投影点
			let disLine = this._line2Temp.length();
			let proj_begin = this.vecProjTemp.length();
			
			let proj_end = this.vec2Subtract(this.vecProjTemp , this._line2Temp, this.proj_endTemp).length();

			let projlengh = proj_begin + proj_end;
			if ((disLine + 1) >= projlengh) {
				//投影在线段上

				let dis = Math.floor(Math.sqrt(this._circleVec2Temp.lengthSqr() - this.vecProjTemp.lengthSqr()));
				let disRadius = _radius1 / 100;
				if (dis < disRadius) {
					//需要修正
					amendline2 = true;
					let amendDis = 1 + Math.floor(_radius1 / 100 - dis);
					this.vec2Subtract(this._circleVec2Temp , this.vecProjTemp, this.angelVecTemp);
					let angle1 = Math.atan2 (this.angelVecTemp.y, this.angelVecTemp.x) * this.Rad2Deg;
					let amendAngle = Math.floor(this.NumberRange(angle1, 360));

					this.AngleDirMove(amendAngle, amendDis, undefined, this.amendLine2PTemp);
				}
			} else {
				//投影不在当前线段上
			}
		}
		if (amendline1 || amendline2) {
			_amend.set(this.amendLine1PTemp.x + this.amendLine2PTemp.x, this.amendLine1PTemp.y + this.amendLine2PTemp.y, 
				this.amendLine1PTemp.z + this.amendLine2PTemp.z);
			return true;
		}
		//对点修正
		let _result1 = this.CollidePointAndCircleRevise(_c1, _arcCen, _radius1, this._outAmend1Temp);
		if (_result1) {
			_amend = this._outAmend1Temp;
			return true;	
		}
		let _result2 = this.CollidePointAndCircleRevise(_c1, this._point1Temp, _radius1, this._outAmend2Temp);
		let _result3 = this.CollidePointAndCircleRevise(_c1, this._point2Temp, _radius1, this._outAmend3Temp);

		if (_result2 || _result3) {
			_amend.set(this._outAmend2Temp.x + this._outAmend3Temp.x, this._outAmend2Temp.y + this._outAmend3Temp.y, 
				this._outAmend2Temp.z + this._outAmend3Temp.z);
			return true;
		}
		return false;
	}

	/**
	 * 圆和正圆扇面的碰撞,不带位置修正
	 */ 
	public static CollideCircleAndArcArea(_c1:Vec3,_radius1:number, _arcCen:Vec3, _arcRadius:number, _arcAngle:number, _arcAngleSize:number):boolean{
		let radiusSum = _radius1 + _arcRadius;
		let sqrRadiusSum = radiusSum * radiusSum;
		let sqrDistance = this.sqrMagnitude (_c1, _arcCen);

		if (sqrDistance >= sqrRadiusSum) {
			return false;
		}
		let _angle = MathUtil.Angle(MathUtil.vec2Subtract(_c1 , _arcCen));
		let _point1Angle = _arcAngle + _arcAngleSize;
		let _point2Angle = _arcAngle - _arcAngleSize;

		let inArc;
		if (_point2Angle < 0) {
			let _angle1 = Math.floor(this.NumberRange(_angle - _point2Angle, 360));
			if (_angle1 >= 0 && _angle1 <= (_point1Angle - _point2Angle)) {
				inArc = true;
			} else {
				inArc = false;
			}
		} 
		else if(_point1Angle > 360){
			let _delA = _point1Angle - 360;
			let _angle1 = Math.floor(this.NumberRange(_angle - _delA, 360));
			if (_angle1 >= (_point2Angle - _delA) && _angle1 <= 360) {
				inArc = true;
			} else {
				inArc = false;
			}
		}
		else {
			if (_angle >= _point2Angle && _angle <= _point1Angle) {
				inArc = true;
			} else {
				inArc = false;
			}
		}
		if (inArc) {
			return true;
		}
		return false;
	}

  
}