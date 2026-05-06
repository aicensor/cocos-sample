import { _decorator, Component, Node, Label, Prefab, sys, Sprite, SpriteFrame } from 'cc';
import { UIWindow } from '../../Common/UIWindow';
import { EventManager } from '../../Common/Event/EventManager';
import { EventType } from '../../Common/Event/EventType';
import { User } from '../../../Models/User';
import List from '../../Common/ScrollView/List';
import { ListView } from '../../Common/ListView/ListView';
import { UIInputBox } from '../../Common/UIInputBox';
import { ListViewItem } from '../../Common/ListView/ListViewItem';
import { UIGameAchievementsItem } from './UIGameAchievementsItem';
import { CharacterManager } from '../Managers/CharacterManager';
import { TeamType2 } from '../enums/TeamType2';
import { Creature } from '../Enities/Creature';
import { BattleGlobal } from '../Utils/BattleGlobal';
import { BattleService } from '../../../Services/BattleService';
import { NetClientBattle } from '../../../Network/Battle/NetClientBattle';
import { DataManager } from '../../../Managers/DataManager';
import { TeamInfoVo } from '../../../Vo/TeamInfoVo';
import { UserInfoVo2 } from '../../../Vo/UserInfoVo2';
import { UserInfoVo } from '../../../Vo/UserInfoVo';
import { LookRecordType } from '../enums/LookRecordType';
import { HashMap } from '../../../../../Scripts/Utils/HashMap';
import { Constant } from 'db://assets/Scripts/Utils/Constant';
import { AchievementVo } from '../Vo/AchievementVo';
import { DataUtil } from '../../../Utils/DataUtil';
import { RoomService } from '../../../Services/RoomService';
import { UserService } from '../../../Services/UserService';

const { ccclass, property } = _decorator;

/**
 * 战绩面板（Game Record UI）
 *
 * 负责展示比赛结果、玩家排名与奖励信息。
 */
@ccclass('UIGameAchievements')
export class UIGameAchievements extends Component {

  /* ────── UI Elements ────── */

  @property(List) private list = null as unknown as List;
  @property(ListView) public listMain: ListView = null as unknown as ListView;
  @property(Label) public blueKillValue: Label = null;
  @property(Label) public redKillValue: Label = null;
  @property(Sprite) public victorySprite: Sprite = null;
  @property(Sprite) public loseSprite: Sprite = null;
  @property(Node) public blueCoinNode: Node = null as unknown as Node;
  @property(Node) public redCoinNode: Node = null as unknown as Node;

  /* ────── Runtime State ────── */

  /** Index of the currently selected player in the list. */
  private selectedIndex = 0;

  /** All players that will be shown in the list (already sorted). */
  private items: UserInfoVo[] = [];

  /** The type of record we are looking at – settlement / history / look‑in‑game. */
  private lookRecordType = LookRecordType.LookRecord;

  /** Id of the user whose personal data we want to highlight (0 → no highlight). */
  private userId = 0;

  private uiGameAchievementsItem: UIGameAchievementsItem = null;


  /* ────── Lifecycle ────── */

  onLoad() {
    this.listMain.owner = this;
    this.listMain.isAddScene = false;
    EventManager.Instance.addListener(EventType.ListView_OnItemSelected, this.onItemSelected, this);
  }

  /** Called when the component is destroyed. */
  onDestroy() {
    this.listMain.removeListener();
    EventManager.Instance.removeAll(this);
  }

  /* ────── Public API ────── */

  /**
   * Show / hide this UI.
   * @param type The kind of record that should be displayed
   * @param userId Id of the player we want to highlight (0 = none)
   */
  public show(type: LookRecordType, userId: number | string = 0): void {
    this.lookRecordType = type;
    this.userId = Number(userId);

    const teamInfo = BattleGlobal.battleRecordData[0] as TeamInfoVo;

    // Update score / victory indicators
    this.setKillValues(teamInfo);
    this.setBattleResultSprite(teamInfo);

    // Show coin nodes only for settlement/history records.
    if (type === LookRecordType.GameSettlement || type === LookRecordType.HistoryRecord) {
      // 2026-03-09 iro modify : to block calculate win&lose coin base on room price and give constant amount from server system param
      // const { blue, red } = this.calculateCoinsForTeams(teamInfo);

      const { blue, red } = this.calculateCoinsForTeams2(teamInfo);
      //iro end
      this.setCoinNode(this.blueCoinNode, blue);
      this.setCoinNode(this.redCoinNode, red);
      this.blueCoinNode.active = true;
      this.redCoinNode.active = true;
    } else {
      this.blueCoinNode.active = false;
      this.redCoinNode.active = false;
    }

    // Populate the list.
    this.refreshUI();
  }

  /** Hide the UI. */
  public hide(): void { this.node.active = false; }

  /* ────── Private Helpers ────── */

  /**
   * Update the score labels.
   */
  private setKillValues(teamInfo: TeamInfoVo): void {
    this.blueKillValue.string = String(teamInfo.blueScore);
    this.redKillValue.string = String(teamInfo.redScore);
    this.node.active = true;
  }

  /**
   * Show victory / defeat sprite based on the logged‑in user.
   */
  private setBattleResultSprite(teamInfo: TeamInfoVo): void {
    const currentUser = teamInfo.userList.find(u => u.userId === User.Instance.user.id);

    if (!currentUser) { return; }

    const battleIsFinished =
      this.lookRecordType === LookRecordType.GameSettlement ||
      this.lookRecordType === LookRecordType.HistoryRecord;

    this.victorySprite.node.active = battleIsFinished && currentUser.isVictory;
    this.loseSprite.node.active = battleIsFinished && !currentUser.isVictory;
  }

  /**
   * Set the label that shows coin value.
   */
  private setCoinNode(node: Node, amount: number): void {
    const label = node.getChildByName('value')?.getComponent(Label);
    if (label) { label.string = UserService.Instance.numformat(amount); }
  }

  /**
   * Refresh the whole list – clears it first and then rebuilds.
   */
  private refreshUI(): void {
    this.clearList();
    this.initGameAchievements();
  }

  /** Remove all items from the ListView. */
  private clearList(): void { this.listMain.RemoveAll(); }

  /* ────── Building the data set ────── */

  /**
   * Main entry point that builds `this.items` and tells the list how many rows it has.
   */
  private initGameAchievements(): void {
    const [teamInfo, _] = BattleGlobal.battleRecordData as [TeamInfoVo, HashMap];

    // 1️⃣ Build a flat array in the desired order (blue‑red‑blue‑red…).
    let sorted = this.buildSortedPlayerList(teamInfo);

    // 2️⃣ Apply coin reward/penalty for each player.
    const rewards = this.computeRewards(teamInfo);
    sorted.forEach((player, idx) => {
      player.achievementList = player.achievementList
        .filter(a => a.itemId !== rewards.coinItemId)
        .concat(rewards.rewardForPlayer(idx));
    });

    // 3️⃣ Update the list UI.
    this.items = sorted;
    this.list.numItems = this.items.length;   // triggers ListView to request render callbacks.
  }

  /**
   * Returns a flat array of UserInfoVo objects in the order:
   * blue‑red‑blue‑red… (top scorer first on each team).
   */
  private buildSortedPlayerList(teamInfo: TeamInfoVo): UserInfoVo[] {
    const blueTeam = [...teamInfo.userList].filter(u => u.teamType2 === TeamType2.Blue);
    const redTeam  = [...teamInfo.userList].filter(u => u.teamType2 === TeamType2.Red);

    // Sort each team by score descending.
    blueTeam.sort((a, b) => b.score - a.score);
    redTeam.sort((a, b) => b.score - a.score);

    const maxLen = Math.max(blueTeam.length, redTeam.length);
    const result: UserInfoVo[] = [];

    for (let i = 0; i < maxLen; ++i) {
      if (i < blueTeam.length) { result.push(blueTeam[i]); }
      if (i < redTeam.length)  { result.push(redTeam[i]); }
    }

    return result;
  }

  /**
   * Computes the coin reward/penalty that each player will receive.
   *
   * @returns An object containing the coin id, the winning amount and a helper
   *          function to get a reward for any player index (0‑based).
   */
  private computeRewards(teamInfo: TeamInfoVo) {
    const roomTypeId = teamInfo.roomTypeId ?? BattleGlobal.getRoomInfo().roomTypeId;
    const roomType   = RoomService.Instance.getRoomType(roomTypeId);

    // Grab the current system fee configuration from localStorage.
    const sysConfig = this.loadSysConfig();

    const vipFee  = Number(sysConfig.vipFeeReduce?.configValue || 0);
    const priceFee = Number(sysConfig.roomPriceFee?.configValue || 0);

    // Winning amount – only the *roomPrice* part is modified by VIP fee.
    // The logic mirrors the original code that removed the “experience”
    // reward from the UI and kept it as a normal experience item (handled
    // elsewhere in the game).
    const winCoin = Math.round(
      roomType.roomPrice * (1 - priceFee / 100)
    );
    const loseCoin = -roomType.roomPrice;

    const coinItemId = DataUtil.queryItemByType(Constant.ItemType.COIN)?.ID ?? 0;
    const expItemId  = DataUtil.queryItemByType(Constant.ItemType.EXPE)?.ID  ?? 0;

    /**
     * For a player at a given index, returns an array of AchievementVo objects
     * that contains the coin reward for that player.
     */
    const rewardForPlayer = (idx: number): AchievementVo[] => {
      // The first element is always the winner – we figure out which team won
      // by looking at the first player in the sorted list.
      const isWinner =
        idx === 0 && this.isFirstTeamWinner(teamInfo, roomTypeId);

      const coinAmount = isWinner ? winCoin : loseCoin;
      return [new AchievementVo(coinItemId, coinAmount)];
    };

    return { coinItemId, expItemId, rewardForPlayer };
  }

  /**
   * Returns true if the first team in `teamInfo` won the match.
   */
  private isFirstTeamWinner(teamInfo: TeamInfoVo, roomTypeId: number): boolean {
    const winner = teamInfo.userList[0];
    return (winner.teamType2 === TeamType2.Blue) ? winner.isVictory : !winner.isVictory;
  }

  /**
   * Loads the system config from `localStorage` once per frame.
   */
  private loadSysConfig(): { vipFeeReduce?: any; roomPriceFee?: any } {
    const raw = sys.localStorage.getItem(Constant.KEY_SYS);
    if (!raw) { return {}; }
    try {
      const list = JSON.parse(raw);
      return {
        vipFeeReduce: list.find((i: any) => i.id === 'vipFeeReduce'),
        roomPriceFee: list.find((i: any) => i.id === 'roomPriceFee')
      };
    } catch { /* malformed data – fall back to defaults */ }
    return {};
  }

  /**
   * Calculate coin amounts that should be shown in the blue/red nodes
   * for settlement/history records.  The logic is extracted from `show()`
   * so that it can be unit‑tested separately.
   */
  // private calculateCoinsForTeams(teamInfo: TeamInfoVo) {
  //   const roomTypeId = teamInfo.roomTypeId ?? BattleGlobal.getRoomInfo().roomTypeId;
  //   const roomType = RoomService.Instance.getRoomType(roomTypeId);

  //   const winCoin = Math.round(
  //     roomType.roomPrice * (1 - Number(this.loadSysConfig().roomPriceFee?.configValue || 0) / 100)
  //   );
  //   // const loseCoin = -roomType.roomPrice;
  //   const loseCoin = 0;

  //   // The first player in the list is always the winner of the match.
  //   const isBlueTeamVictory =
  //     teamInfo.userList[0].teamType2 === TeamType2.Blue
  //       ? teamInfo.userList[0].isVictory
  //       : !teamInfo.userList[0].isVictory;

  //   return {
  //     blue: isBlueTeamVictory ? winCoin : loseCoin,
  //     red:  isBlueTeamVictory ? loseCoin : winCoin
  //   };
  // }

  /**
   * No room price
   */
  private calculateCoinsForTeams2(teamInfo: TeamInfoVo) {
    const roomTypeId = teamInfo.roomTypeId ?? BattleGlobal.getRoomInfo().roomTypeId;
    const roomType = RoomService.Instance.getRoomType(roomTypeId);
    if (roomType.roomPrice == 0) {  // training room no coin as reward
      return {
        blue: 0,
        red: 0
      }
    }
    var sysData = sys.localStorage.getItem(Constant.KEY_SYS);
    var sysDataList = [];
    if(sysData != null)sysDataList = JSON.parse(sysData);
    
    let victoryCoin = sysDataList.find((item)=> {
      return item.id == "victoryCoin"
    }).configValue;
    let loseCoin = sysDataList.find((item)=> {
      return item.id == "loseCoin"
    }).configValue;
    // The first player in the list is always the winner of the match.
    const isBlueTeamVictory =
      teamInfo.userList[0].teamType2 === TeamType2.Blue
        ? teamInfo.userList[0].isVictory
        : !teamInfo.userList[0].isVictory;

    return {
      blue: isBlueTeamVictory ? victoryCoin : loseCoin,
      red:  isBlueTeamVictory ? loseCoin : victoryCoin
    };
  }

  /* ────── ListView callbacks ────── */

  /**
   * Called by the List component whenever a row needs to be rendered.
   */
  OnGameAchievementsListRender(node: Node, index: number): void {
    const item = node.getComponent(UIGameAchievementsItem);
    this.listMain.AddItem(node, item as unknown as ListViewItem);

    // Pass all required data into the item component.
    item?.SetItemInfo(
      this.items[index],
      index === this.selectedIndex,
      index,
      this,
      this.lookRecordType,
      this.userId
    );
  }

  /** Store a reference to the selected item so we can highlight it later. */
  private onItemSelected(param: any): void {
    this.uiGameAchievementsItem = param[0] as UIGameAchievementsItem;
  }
}
