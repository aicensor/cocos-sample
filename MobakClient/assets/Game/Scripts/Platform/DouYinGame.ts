import { view } from "cc";
import { Constant } from "db://assets/Scripts/Utils/Constant";
import { UserService } from "../Services/UserService";
import { MessageBox, MessageBoxType } from "../UI/Common/MessageBox";

/**
 * 抖音小游戏
 */
export class DouYingGame{

    public static Login() {
        let tt = window['tt'];
        tt.login({
          success(res) {
            if (res.code) {
              //console.log('抖音登录获取: code=' + res.code)
              const resInfo = tt.getSystemInfoSync();
              //console.log('抖音设备机型: model=' + resInfo.brand + ' ' + resInfo.model);
              //发起网络请求
              tt.request({
                url: Constant.httpUrl + 'AppletsController/douyingLogin',
                data: {
                  code: res.code,
                  model: resInfo.brand + ' ' + resInfo.model,
                  anonymous_code: res.anonymousCode
                },
                method: 'POST',
                header: {
                  'content-type': 'application/json'
                },
                success(res) {
                  let openId = res.data.data;
                  //console.log('douyingLogin 返回：' + openId);
                  if (openId) {
                    UserService.Instance.SendLoginByOpenId(openId, '', '', 2);
                  } else {
                    MessageBox.Show('获取openId, 请重新进入', "错误", MessageBoxType.Error);
                  }
                }
              })
            } else {
              //console.log('登录失败！' + res.errMsg)
            }
          },
          fail() {
            //console.log('tt.login fail');
          }
        })
      }

       //同步抖音昵称和头像
  public static getDouyingNameAvatar() {
    let tt = window['tt'];
    let callback = (username, avatarUrl) => {
      //回调请求改名
      UserService.Instance.SendUpdateNickName(username, avatarUrl);
    }
    DouYingGame.LoginCallback(tt, callback);
  }

  public static LoginCallback(tt: any, callback: any): void {
    let sysInfo = view.getVisibleSize();
    let width = sysInfo.width;
    let height = sysInfo.height;
    tt.getSetting({
      success(res) {
        //console.log("res.authSetting:" + res.authSetting);
        if (res.authSetting["scope.userInfo"]) {
          //console.log("用户已授权");
          tt.getUserInfo({
            success(res) {
              if (callback) {
                callback(res.userInfo.nickName, res.userInfo.avatarUrl);
              }
            }
          });
        }
        else {
          //console.log("用户未授权");
          // MessageBox.Show("请同意获取用户信息", "请求授权");

          tt.authorize({
            scope: 'scope.userInfo',
            success: () => {
              tt.showToast({ title: '授权成功' });
            },
            fail: (res) => {
              //console.log(`授权失败 : ${res.errMsg}`)
              tt.showToast({ title: '授权失败'});
              //打开授权设置
              tt.openSetting({
                success(res2) {
                  //console.log(res2);
                },
                fail(res2) {
                  //console.log(`openSetting 调用失败`);
                },
              });
            }
          });
        }
      }
    });
  }
}