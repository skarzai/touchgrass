require 'xcodeproj'

project_path = File.join(__dir__, 'BrainRot.xcodeproj')
project = Xcodeproj::Project.open(project_path)

project.targets.each do |target|
  target.build_configurations.each do |config|
    case target.name
    when 'BrainRot'
      config.build_settings['PRODUCT_BUNDLE_IDENTIFIER'] = 'com.safee.TouchGrass'
      config.build_settings.delete('PRODUCT_BUNDLE_IDENTIFIER[sdk=iphoneos*]')
    when 'DeviceActivityMonitorExtension'
      config.build_settings['PRODUCT_BUNDLE_IDENTIFIER'] = 'com.safee.TouchGrass.DeviceActivityMonitor'
      config.build_settings.delete('PRODUCT_BUNDLE_IDENTIFIER[sdk=iphoneos*]')
    when 'DeviceActivityReportExtension'
      config.build_settings['PRODUCT_BUNDLE_IDENTIFIER'] = 'com.safee.TouchGrass.DeviceActivityReport'
      config.build_settings.delete('PRODUCT_BUNDLE_IDENTIFIER[sdk=iphoneos*]')
    end
  end
  puts "#{target.name}: #{target.build_configurations.first.build_settings['PRODUCT_BUNDLE_IDENTIFIER']}"
end

project.save
puts "✅ All bundle IDs fixed"
