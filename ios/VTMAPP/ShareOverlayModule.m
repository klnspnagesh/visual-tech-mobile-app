#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(ShareOverlayModule, NSObject)

RCT_EXTERN_METHOD(isShareSheetPresented:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

@end
