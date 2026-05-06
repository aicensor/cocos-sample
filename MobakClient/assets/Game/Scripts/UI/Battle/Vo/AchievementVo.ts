/**
 * 战斗收益实体
 */
export class AchievementVo{

  public itemId:number;  //道具id
  public count:number;  //道具数量
  
  constructor(itemId:number, count:number){
    this.itemId = itemId;
    this.count = count;
  }
}